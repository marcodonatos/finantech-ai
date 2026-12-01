
import { Router } from "express";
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

router.use(authMiddleware);

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");

  next();
});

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

  try {
    const user = await prisma.user.update({
      where: {
        id: parsedUserId.data,
      },

      data: {
        aiConsent: true,

        aiConsentAt: new Date(),

        aiConsentVersion: AI_CONSENT_VERSION,
      },

      select: consentSelect,
    });

    res.status(200).json({
      message:
        "Autorização concedida com sucesso.",

      ...formatConsent(user),
    });
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      res.status(401).json({
        message: "Sessão inválida.",
      });

      return;
    }

    logError("conceder autorização", error);

    res.status(500).json({
      message:
        "Não foi possível registrar a autorização.",
    });
  }
});

// ==========================================
// 6. DELETE - REVOGAR CONSENTIMENTO
// ==========================================

router.delete("/", async (req: AuthRequest, res) => {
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

    res.status(200).json({
      message:
        "Autorização revogada com sucesso.",

      ...formatConsent(user),
    });
  } catch (error) {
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
