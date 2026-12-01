
import type {
  Response,
  NextFunction,
} from "express";

import { z } from "zod";

import { prisma } from "../lib/prisma";

import type { AuthRequest } from "./authMiddleware";

import { AI_CONSENT_VERSION } from "../config/aiConsent";

// ==========================================
// 1. VALIDAÇÃO DO IDENTIFICADOR
// ==========================================

const userIdSchema = z.uuid();

// ==========================================
// 2. MIDDLEWARE DE CONSENTIMENTO
// ==========================================

export async function aiConsentMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  // Impede o armazenamento da resposta em cache.
  res.setHeader("Cache-Control", "no-store");

  // ========================================
  // 3. VALIDAR USUÁRIO AUTENTICADO
  // ========================================

  const parsedUserId = userIdSchema.safeParse(
    req.userId
  );

  if (!parsedUserId.success) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });

    return;
  }

  const userId = parsedUserId.data;

  try {
    // ======================================
    // 4. CONSULTAR CONSENTIMENTO
    // ======================================

    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },

      select: {
        aiConsent: true,
        aiConsentAt: true,
        aiConsentVersion: true,
      },
    });

    if (!user) {
      res.status(401).json({
        message: "Sessão inválida.",
      });

      return;
    }

    // ======================================
    // 5. VALIDAR DATA DO CONSENTIMENTO
    // ======================================

    const consentTimestamp =
      user.aiConsentAt?.getTime();

    const hasValidConsentDate =
      consentTimestamp !== undefined &&
      Number.isFinite(consentTimestamp) &&
      consentTimestamp > 0 &&
      consentTimestamp <= Date.now();

    // ======================================
    // 6. VALIDAR AUTORIZAÇÃO E VERSÃO
    // ======================================

    const hasValidConsent =
      user.aiConsent === true &&
      hasValidConsentDate &&
      user.aiConsentVersion === AI_CONSENT_VERSION;

    if (!hasValidConsent) {
      res.status(403).json({
        code: "AI_CONSENT_REQUIRED",

        message:
          "Você precisa autorizar o processamento " +
          "dos dados financeiros antes de utilizar " +
          "o Assistente IA.",

        currentVersion: AI_CONSENT_VERSION,
      });

      return;
    }
  } catch (error) {
    // ======================================
    // 7. TRATAMENTO SEGURO DE ERROS
    // ======================================

    console.error(
      "[Assistente IA] Erro ao verificar consentimento.",
      {
        name:
          error instanceof Error
            ? error.name
            : "UnknownError",
      }
    );

    res.status(500).json({
      message:
        "Não foi possível verificar sua autorização. " +
        "Tente novamente.",
    });

    return;
  }

  // ========================================
  // 8. AUTORIZAR PROCESSAMENTO
  // ========================================

  next();
}
