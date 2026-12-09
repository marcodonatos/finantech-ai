
import {
  Router,
  type Response,
  type NextFunction,
} from "express";
import { z } from "zod";

import { prisma } from "../lib/prisma";

import {
  authMiddleware,
  type AuthRequest,
} from "../middlewares/authMiddleware";

import { TERMS_VERSION } from "../config/terms";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";

const router = Router();


// ==========================================
// CONFIGURAÇÕES DE EXCLUSÃO DE CONTA
// ==========================================


const MAX_PASSWORD_BYTES = 72;

const deleteAccountSchema = z.strictObject({
  password: z
    .string()
    .min(1)
    .max(MAX_PASSWORD_BYTES)
    .refine(
      (password) =>
        Buffer.byteLength(password, "utf8") <=
        MAX_PASSWORD_BYTES,
      {
        message:
          "A senha deve possuir no máximo 72 bytes.",
      }
    ),

  confirmation: z.literal("EXCLUIR"),
});


const deleteAccountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 5,

  standardHeaders: "draft-7",
  legacyHeaders: false,

  keyGenerator: (req) => {
    return (req as AuthRequest).userId!;
  },

  message: {
    code: "ACCOUNT_DELETE_RATE_LIMIT",
    message:
      "Muitas tentativas de exclusão. Aguarde 15 minutos e tente novamente.",
  },
});

// ==========================================
// CONFIGURAÇÕES DE EXPORTAÇÃO DE DADOS
// ==========================================

const exportAccountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 5,

  standardHeaders: "draft-7",

  legacyHeaders: false,

  keyGenerator: (req) => {
    return (req as AuthRequest).userId!;
  },

  message: {
    code: "ACCOUNT_EXPORT_RATE_LIMIT",

    message:
      "Muitas solicitações de exportação. " +
      "Aguarde 15 minutos e tente novamente.",
  },
});

// ==========================================
// VALIDAÇÃO DO USUÁRIO AUTENTICADO
// ==========================================

function validateAccountUser(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  const parsedUserId = z.uuid().safeParse(
    req.userId
  );

  if (!parsedUserId.success) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });

    return;
  }

  next();
}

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
// 1. PROTEÇÃO CONTRA CACHE
// ==========================================

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// ==========================================
// 2. AUTENTICAÇÃO OBRIGATÓRIA
// ==========================================

router.use(authMiddleware);

// ==========================================
// 3. CONSULTAR INFORMAÇÕES DA CONTA
// ==========================================

router.get("/", async (req: AuthRequest, res) => {
  const parsedUserId = z.uuid().safeParse(req.userId);

  if (!parsedUserId.success) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });

    return;
  }

  const userId = parsedUserId.data;

  try {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },

      select: {
        id: true,
        name: true,
        email: true,

        createdAt: true,
        updatedAt: true,

        termsAccepted: true,
        termsAcceptedAt: true,
        termsAcceptedVersion: true,

        aiConsent: true,
        aiConsentAt: true,
        aiConsentVersion: true,

        _count: {
          select: {
            transactions: true,
            budgets: true,
            goals: true,
            investments: true,
          },
        },
      },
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

    const acceptedAt =
      user.termsAcceptedAt?.getTime();

    const validTerms =
      user.termsAccepted === true &&
      typeof acceptedAt === "number" &&
      Number.isFinite(acceptedAt) &&
      acceptedAt > 0 &&
      acceptedAt <= Date.now() &&
      user.termsAcceptedVersion === TERMS_VERSION;

    res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },

      terms: {
        accepted: validTerms,
        acceptedAt: user.termsAcceptedAt,
        acceptedVersion: user.termsAcceptedVersion,
        currentVersion: TERMS_VERSION,
      },

      aiConsent: {
        recordedConsent: user.aiConsent,
        acceptedAt: user.aiConsentAt,
        acceptedVersion: user.aiConsentVersion,
      },

      dataSummary: {
        transactions: user._count.transactions,
        budgets: user._count.budgets,
        goals: user._count.goals,
        investments: user._count.investments,
      },
    });
  } catch (error) {
    if (isResponseClosed(res)) {
  return;
}
    console.error("Falha ao consultar conta:", {
      name:
        error instanceof Error
          ? error.name
          : "UnknownError",
    });

    res.status(500).json({
      message:
        "Não foi possível consultar as informações da conta.",
    });
  }
});


// ==========================================
// 4. EXPORTAÇÃO DOS DADOS DO USUÁRIO
// ==========================================

router.get(
  "/export",
  validateAccountUser,
  exportAccountLimiter,
  async (req: AuthRequest, res) => {
  const parsedUserId = z.uuid().safeParse(req.userId);

  if (!parsedUserId.success) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });

    return;
  }

  const userId = parsedUserId.data;

  try {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },

      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        updatedAt: true,

        // Termos de Uso
        termsAccepted: true,
        termsAcceptedAt: true,
        termsAcceptedVersion: true,

        // Consentimento de IA
        aiConsent: true,
        aiConsentAt: true,
        aiConsentVersion: true,

        // Movimentações
        transactions: {
          select: {
            id: true,
            description: true,
            category: true,
            amount: true,
            type: true,
            date: true,
            createdAt: true,
            updatedAt: true,
          },

          orderBy: {
            date: "desc",
          },
        },

        // Orçamentos
        budgets: {
          select: {
            id: true,
            category: true,
            limit: true,
            month: true,
            createdAt: true,
            updatedAt: true,
          },

          orderBy: {
            month: "desc",
          },
        },

        // Metas financeiras
        goals: {
          select: {
            id: true,
            title: true,
            targetAmount: true,
            currentAmount: true,
            deadline: true,
            createdAt: true,
            updatedAt: true,
          },

          orderBy: {
            createdAt: "desc",
          },
        },

        // Investimentos
        investments: {
          select: {
            id: true,
            name: true,
            ticker: true,
            category: true,
            quantity: true,
            averagePrice: true,
            currentPrice: true,
            createdAt: true,
            updatedAt: true,
          },

          orderBy: {
            createdAt: "desc",
          },
        },
      },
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

    const exportedAt = new Date().toISOString();

    const exportData = {
      metadata: {
        application: "FinanTech AI",
        exportVersion: "1.0",
        exportedAt,
        currency: "BRL",
      },

      account: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },

      privacy: {
        terms: {
          recordedAcceptance: user.termsAccepted,
          acceptedAt: user.termsAcceptedAt,
          acceptedVersion: user.termsAcceptedVersion,
        },

        aiConsent: {
          recordedConsent: user.aiConsent,
          acceptedAt: user.aiConsentAt,
          acceptedVersion: user.aiConsentVersion,
        },
      },

      summary: {
        transactions: user.transactions.length,
        budgets: user.budgets.length,
        goals: user.goals.length,
        investments: user.investments.length,
      },

      financialData: {
        transactions: user.transactions,
        budgets: user.budgets,
        goals: user.goals,
        investments: user.investments,
      },
    };

    const filename =
      `finantech-dados-${exportedAt.slice(0, 10)}.json`;

    res.setHeader(
      "Content-Type",
      "application/json; charset=utf-8"
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    );

    res.setHeader("Cache-Control", "no-store");

    res.status(200).send(
      JSON.stringify(exportData, null, 2)
    );
  } catch (error) {
    if (isResponseClosed(res)) {
      return;
    }

    res.removeHeader("Content-Disposition");
    console.error("Falha na exportação dos dados:", {
      name:
        error instanceof Error
          ? error.name
          : "UnknownError",
    });

    res.status(500).json({
      message:
        "Não foi possível exportar os dados da conta.",
    });
  }
});



// ==========================================
// 5. EXCLUSÃO DEFINITIVA DA CONTA
// ==========================================

router.delete(
  "/",

  validateAccountUser,

  deleteAccountLimiter,

  async (req: AuthRequest, res) => {
    const parsedUserId = z.uuid().safeParse(
      req.userId
    );

    if (!parsedUserId.success) {
      res.status(401).json({
        message: "Usuário não autenticado.",
      });

      return;
    }

    const parsed = deleteAccountSchema.safeParse(
      req.body
    );

    if (!parsed.success) {
      res.status(400).json({
        code: "INVALID_DELETE_CONFIRMATION",

        message:
          "Informe sua senha atual e confirme a exclusão da conta.",
      });

      return;
    }

    const userId = parsedUserId.data;

    const { password } = parsed.data;

    try {
      // ====================================
      // CONSULTAR CONTA AUTENTICADA
      // ====================================

      if (isResponseClosed(res)) {
        return;
      }

      const user = await prisma.user.findUnique({
        where: {
          id: userId,
        },

        select: {
          id: true,
          password: true,
        },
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

      // ====================================
      // CONFIRMAR SENHA ATUAL
      // ====================================

      const validPassword = await bcrypt.compare(
        password,
        user.password
      );

      if (isResponseClosed(res)) {
        return;
      }

      if (!validPassword) {
        res.status(403).json({
          code: "INVALID_PASSWORD",

          message:
            "A senha informada está incorreta.",
        });

        return;
      }

      // ====================================
      // EXCLUIR CONTA AUTENTICADA
      // ====================================

      const result = await prisma.user.deleteMany({
        where: {
          id: userId,

          password: user.password,
        },
      });

      // A exclusão pode ter sido concluída
      // mesmo se a conexão for encerrada.

      if (isResponseClosed(res)) {
        return;
      }

      // ====================================
      // CONFIRMAR EXCLUSÃO
      // ====================================

      if (result.count !== 1) {
        res.status(409).json({
          code: "ACCOUNT_DELETE_CONFLICT",

          message:
            "Não foi possível concluir a exclusão. Autentique-se novamente.",
        });

        return;
      }

      res.status(200).json({
        success: true,

        message:
          "Conta excluída com sucesso.",
      });
    } catch (error) {
      console.error(
        "Falha na exclusão da conta:",
        {
          name:
            error instanceof Error
              ? error.name
              : "UnknownError",
        }
      );

      if (isResponseClosed(res)) {
        return;
      }

      res.status(500).json({
        message:
          "Não foi possível excluir a conta. Tente novamente mais tarde.",
      });
    }
  }
);

export default router;
