
import type { Response, NextFunction } from "express";

import { prisma } from "../lib/prisma";
import type { AuthRequest } from "./authMiddleware";
import { AI_CONSENT_VERSION } from "../config/aiConsent";

export async function aiConsentMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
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

    if (!hasValidConsent) {
      res.status(403).json({
        code: "AI_CONSENT_REQUIRED",
        message:
          "Você precisa autorizar o processamento dos dados financeiros antes de utilizar o Assistente IA.",
        currentVersion: AI_CONSENT_VERSION,
      });

      return;
    }

    next();
  } catch {
    console.error(
      "[Assistente IA] Erro ao verificar consentimento."
    );

    res.status(500).json({
      message:
        "Não foi possível verificar sua autorização. Tente novamente.",
    });
  }
}
