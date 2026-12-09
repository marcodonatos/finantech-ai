
import { Router } from "express";
import type { Response } from "express";
import { z } from "zod";

import { prisma } from "../lib/prisma";

import {
  authMiddleware,
  type AuthRequest,
} from "../middlewares/authMiddleware";

import { AI_CONSENT_VERSION } from "../config/aiConsent";

const router = Router();

// ==========================================
// 1. AUTENTICAÇÃO E SEGURANÇA HTTP
// ==========================================

router.use((_req, res, next) => {
  res.setHeader(
    "Cache-Control",
    "no-store"
  );

  next();
});

router.use(authMiddleware);

// ==========================================
// 2. VALIDAÇÃO DOS DADOS
// ==========================================

const userIdSchema = z.uuid();

const consentSchema = z
  .object({
    accepted: z.literal(true),

    version: z.literal(AI_CONSENT_VERSION),
  })
  .strict();

// ==========================================
// 3. FUNÇÕES AUXILIARES
// ==========================================

const consentSelect = {
  aiConsent: true,
  aiConsentAt: true,
  aiConsentVersion: true,
} as const;

// ==========================================
// VERIFICAR ESTADO DA RESPOSTA
// ==========================================

function isResponseClosed(
  res: Response
): boolean {
  return (
    res.destroyed ||
    res.writableEnded ||
    res.headersSent
  );
}

// ==========================================
// FORMATAR CONSENTIMENTO
// ==========================================

function formatConsent(user: {
  aiConsent: boolean;
  aiConsentAt: Date | null;
  aiConsentVersion: string | null;
}) {
  const consentTimestamp =
    user.aiConsentAt?.getTime();

  const hasValidConsentDate =
    consentTimestamp !== undefined &&
    Number.isFinite(consentTimestamp) &&
    consentTimestamp > 0 &&
    consentTimestamp <= Date.now();

  const hasValidConsent =
    user.aiConsent === true &&
    hasValidConsentDate &&
    user.aiConsentVersion === AI_CONSENT_VERSION;

  return {
    accepted: hasValidConsent,

    acceptedAt: user.aiConsentAt,

    acceptedVersion: user.aiConsentVersion,

    currentVersion: AI_CONSENT_VERSION,
  };
}

// ==========================================
// IDENTIFICAR REGISTRO INEXISTENTE
// ==========================================

function isRecordNotFoundError(
  error: unknown
): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2025"
  );
}

// ==========================================
// IDENTIFICAR CONFLITO DE TRANSAÇÃO
// ==========================================

function isTransactionConflict(
  error: unknown
): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2034"
  );
}

const MAX_TRANSACTION_ATTEMPTS = 3;

// ==========================================
// REGISTRO SEGURO DE ERROS
// ==========================================

function logError(
  operation: string,
  error: unknown
): void {
  console.error(
    `[Consentimento IA] Falha ao ${operation}.`,
    {
      name:
        error instanceof Error
          ? error.name
          : "UnknownError",
    }
  );
}

// ==========================================
// 4. GET - CONSULTAR CONSENTIMENTO
// ==========================================

router.get("/", async (req: AuthRequest, res) => {
  if (isResponseClosed(res)) {
    return;
  }

  const parsedUserId = userIdSchema.safeParse(
    req.userId
  );

  if (!parsedUserId.success) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });

    return;
  }

  try {
    const user = await prisma.user.findUnique({
      where: {
        id: parsedUserId.data,
      },

      select: consentSelect,
    });

    if (isResponseClosed(res)) {
      return;
    }

    if (!user) {
      res.status(401).json({
        message: "Sessão inválida.",
      });

      return;
    }

    res.status(200).json(
      formatConsent(user)
    );
  } catch (error) {
    logError("consultar autorização", error);

    if (isResponseClosed(res)) {
      return;
    }

    res.status(500).json({
      message:
        "Não foi possível consultar a autorização.",
    });
  }
});

// ==========================================
// 5. POST - CONCEDER CONSENTIMENTO
// ==========================================

router.post("/", async (req: AuthRequest, res) => {
  if (isResponseClosed(res)) {
    return;
  }

  const parsedUserId = userIdSchema.safeParse(
    req.userId
  );

  if (!parsedUserId.success) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });

    return;
  }

  const parsed = consentSchema.safeParse(
    req.body
  );

  if (!parsed.success) {
    res.status(400).json({
      message:
        "Confirme a autorização e a versão atual do termo.",

      currentVersion: AI_CONSENT_VERSION,
    });

    return;
  }

  const userId = parsedUserId.data;

  for (
    let attempt = 1;
    attempt <= MAX_TRANSACTION_ATTEMPTS;
    attempt++
  ) {
    // Não iniciar novas tentativas quando
    // a conexão já estiver encerrada.

    if (isResponseClosed(res)) {
      return;
    }

    try {
      const result = await prisma.$transaction(
        async (tx) => {
          const currentUser =
            await tx.user.findUnique({
              where: {
                id: userId,
              },

              select: consentSelect,
            });

          if (!currentUser) {
            return null;
          }

          const currentConsent =
            formatConsent(currentUser);

          // Preservar a data de um consentimento
          // válido já registrado.

          if (currentConsent.accepted) {
            return {
              user: currentUser,
              updated: false,
            };
          }

          const now = new Date();

          const updatedUser =
            await tx.user.update({
              where: {
                id: userId,
              },

              data: {
                aiConsent: true,

                aiConsentAt: now,

                aiConsentVersion:
                  AI_CONSENT_VERSION,
              },

              select: consentSelect,
            });

          return {
            user: updatedUser,
            updated: true,
          };
        },
        {
          isolationLevel: "Serializable",
        }
      );

      if (isResponseClosed(res)) {
        return;
      }

      if (!result) {
        res.status(401).json({
          message: "Sessão inválida.",
        });

        return;
      }

      const consent = formatConsent(
        result.user
      );

      // Confirmar a consistência do registro.

      if (
        !consent.accepted ||
        consent.acceptedAt === null ||
        consent.acceptedVersion !==
          AI_CONSENT_VERSION
      ) {
        res.status(500).json({
          message:
            "Não foi possível confirmar o registro da autorização.",
        });

        return;
      }

      res.status(200).json({
        message: result.updated
          ? "Autorização concedida com sucesso."
          : "A autorização já está registrada.",

        ...consent,
        consent,
      });

      return;
    } catch (error) {
      if (isResponseClosed(res)) {
        return;
      }

      if (isRecordNotFoundError(error)) {
        res.status(401).json({
          message: "Sessão inválida.",
        });

        return;
      }

      if (isTransactionConflict(error)) {
        if (attempt < MAX_TRANSACTION_ATTEMPTS) {
          continue;
        }

        res.status(409).json({
          code: "AI_CONSENT_CONFLICT",

          message:
            "O registro da autorização foi alterado simultaneamente. Consulte novamente o status e tente outra vez.",
        });

        return;
      }

      logError(
        "conceder autorização",
        error
      );

      res.status(500).json({
        message:
          "Não foi possível registrar a autorização.",
      });

      return;
    }
  }
});

// ==========================================
// 6. DELETE - REVOGAR CONSENTIMENTO
// ==========================================

router.delete("/", async (req: AuthRequest, res) => {
  if (isResponseClosed(res)) {
    return;
  }

  const parsedUserId = userIdSchema.safeParse(
    req.userId
  );

  if (!parsedUserId.success) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });

    return;
  }

  try {
    const user = await prisma.user.update({
      where: {
        id: parsedUserId.data,
      },

      data: {
        aiConsent: false,

        aiConsentAt: null,

        aiConsentVersion: null,
      },

      select: consentSelect,
    });

    // ========================================
    // VERIFICAR CONEXÃO
    // ========================================

    if (isResponseClosed(res)) {
      return;
    }

    // ========================================
    // CONFIRMAR REVOGAÇÃO
    // ========================================

    const consent = formatConsent(user);

    if (
      user.aiConsent !== false ||
      consent.accepted !== false ||
      consent.acceptedAt !== null ||
      consent.acceptedVersion !== null
    ) {
      res.status(500).json({
        message:
          "Não foi possível confirmar a revogação da autorização.",
      });

      return;
    }

    // ========================================
    // RETORNAR CONFIRMAÇÃO
    // ========================================

    res.status(200).json({
      message:
        "Autorização revogada com sucesso.",

      ...consent,
      consent,
    });
  } catch (error) {
    if (isResponseClosed(res)) {
      return;
    }

    if (isRecordNotFoundError(error)) {
      res.status(401).json({
        message: "Sessão inválida.",
      });

      return;
    }

    logError("revogar autorização", error);

    res.status(500).json({
      message:
        "Não foi possível revogar a autorização.",
    });
  }
});

export default router;