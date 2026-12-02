
import { Router } from "express";
import { z } from "zod";

import { prisma } from "../lib/prisma";

import { TERMS_VERSION } from "../config/terms";

import {
  authMiddleware,
  type AuthRequest,
} from "../middlewares/authMiddleware";

const router = Router();

// ==========================================
// 1. VALIDAÇÃO
// ==========================================

const userIdSchema = z.uuid();

const acceptTermsSchema = z
  .object({
    accepted: z.literal(true),
    version: z.literal(TERMS_VERSION),
  })
  .strict();

const termsSelect = {
  termsAccepted: true,
  termsAcceptedAt: true,
  termsAcceptedVersion: true,
} as const;

interface TermsData {
  termsAccepted: boolean;
  termsAcceptedAt: Date | null;
  termsAcceptedVersion: string | null;
}

// ==========================================
// 2. FORMATAÇÃO DA RESPOSTA
// ==========================================

function formatTermsStatus(user: TermsData) {
  const acceptedAt =
    user.termsAcceptedAt?.getTime();

  const validDate =
    typeof acceptedAt === "number" &&
    Number.isFinite(acceptedAt) &&
    acceptedAt > 0 &&
    acceptedAt <= Date.now();

  const accepted =
    user.termsAccepted === true &&
    validDate &&
    user.termsAcceptedVersion === TERMS_VERSION;

  return {
    accepted,

    acceptedAt:
      user.termsAcceptedAt?.toISOString() ?? null,

    acceptedVersion:
      user.termsAcceptedVersion,

    currentVersion: TERMS_VERSION,
  };
}

// ==========================================
// 3. PROTEÇÃO DAS ROTAS
// ==========================================

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.use(authMiddleware);

// ==========================================
// 4. CONSULTAR STATUS DOS TERMOS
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

      select: termsSelect,
    });

    if (!user) {
      res.status(401).json({
        message: "Sessão inválida.",
      });

      return;
    }

    res.status(200).json(
      formatTermsStatus(user)
    );
  } catch (error) {
    console.error("Falha ao consultar termos:", {
      name:
        error instanceof Error
          ? error.name
          : "UnknownError",
    });

    res.status(500).json({
      message:
        "Não foi possível consultar os Termos de Uso.",
    });
  }
});

// ==========================================
// 5. REGISTRAR ACEITE DOS TERMOS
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

  const parsed = acceptTermsSchema.safeParse(
    req.body
  );

  if (!parsed.success) {
    res.status(400).json({
      code: "TERMS_ACCEPTANCE_REQUIRED",

      message:
        "Você precisa aceitar a versão vigente dos Termos de Uso.",

      currentVersion: TERMS_VERSION,
    });

    return;
  }

  try {
    const userId = parsedUserId.data;

    // Evita sobrescrever a data de um aceite
    // válido da mesma versão.
    await prisma.user.updateMany({
      where: {
        id: userId,

        OR: [
          { termsAccepted: false },

          { termsAcceptedAt: null },

          {
            termsAcceptedAt: {
              lte: new Date(0),
            },
          },

          {
            termsAcceptedAt: {
              gt: new Date(),
            },
          },

          { termsAcceptedVersion: null },

          {
            termsAcceptedVersion: {
              not: TERMS_VERSION,
            },
          },
        ],
      },

      data: {
        termsAccepted: true,
        termsAcceptedAt: new Date(),
        termsAcceptedVersion: TERMS_VERSION,
      },
    });

    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },

      select: termsSelect,
    });

    if (!user) {
      res.status(401).json({
        message: "Sessão inválida.",
      });

      return;
    }

    res.status(200).json(
      formatTermsStatus(user)
    );
  } catch (error) {
    console.error("Falha ao registrar aceite:", {
      name:
        error instanceof Error
          ? error.name
          : "UnknownError",
    });

    res.status(500).json({
      message:
        "Não foi possível registrar o aceite dos Termos de Uso.",
    });
  }
});

export default router;
