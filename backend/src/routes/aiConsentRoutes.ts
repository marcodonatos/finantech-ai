
import { Router } from "express";
import { z } from "zod";

import { prisma } from "../lib/prisma";
import {
  authMiddleware,
  type AuthRequest,
} from "../middlewares/authMiddleware";

import { AI_CONSENT_VERSION } from "../config/aiConsent";

const router = Router();

router.use(authMiddleware);

const consentSchema = z.object({
  accepted: z.literal(true),
  version: z.literal(AI_CONSENT_VERSION),
});

// Consultar consentimento
router.get("/", async (req: AuthRequest, res) => {
  if (!req.userId) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });
    return;
  }

  try {
    const user = await prisma.user.findUnique({
      where: {
        id: req.userId,
      },
      select: {
        aiConsent: true,
        aiConsentAt: true,
        aiConsentVersion: true,
      },
    });

    if (!user) {
      res.status(404).json({
        message: "Usuário não encontrado.",
      });
      return;
    }

    const hasValidConsent =
      user.aiConsent &&
      user.aiConsentAt !== null &&
      user.aiConsentVersion === AI_CONSENT_VERSION;

    res.status(200).json({
      accepted: hasValidConsent,
      acceptedAt: user.aiConsentAt,
      acceptedVersion: user.aiConsentVersion,
      currentVersion: AI_CONSENT_VERSION,
    });
  } catch (error) {
    console.error("Erro ao consultar consentimento.");

    res.status(500).json({
      message: "Não foi possível consultar a autorização.",
    });
  }
});

// Conceder consentimento
router.post("/", async (req: AuthRequest, res) => {
  if (!req.userId) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });
    return;
  }

  const parsed = consentSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message:
        "Confirme a autorização e a versão atual do termo.",
    });
    return;
  }

  try {
    const user = await prisma.user.update({
      where: {
        id: req.userId,
      },
      data: {
        aiConsent: true,
        aiConsentAt: new Date(),
        aiConsentVersion: AI_CONSENT_VERSION,
      },
      select: {
        aiConsent: true,
        aiConsentAt: true,
        aiConsentVersion: true,
      },
    });

    res.status(200).json({
      message: "Autorização concedida com sucesso.",
      accepted: user.aiConsent,
      acceptedAt: user.aiConsentAt,
      acceptedVersion: user.aiConsentVersion,
      currentVersion: AI_CONSENT_VERSION,
    });
  } catch (error) {
    console.error("Erro ao conceder consentimento.");

    res.status(500).json({
      message: "Não foi possível registrar a autorização.",
    });
  }
});

// Revogar consentimento
router.delete("/", async (req: AuthRequest, res) => {
  if (!req.userId) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });
    return;
  }

  try {
    await prisma.user.update({
      where: {
        id: req.userId,
      },
      data: {
        aiConsent: false,
        aiConsentAt: null,
        aiConsentVersion: null,
      },
    });

    res.status(200).json({
      message: "Autorização revogada com sucesso.",
      accepted: false,
      acceptedAt: null,
      acceptedVersion: null,
      currentVersion: AI_CONSENT_VERSION,
    });
  } catch (error) {
    console.error("Erro ao revogar consentimento.");

    res.status(500).json({
      message: "Não foi possível revogar a autorização.",
    });
  }
});

export default router;
