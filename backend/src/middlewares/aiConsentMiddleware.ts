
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
// 2. RESULTADO DA VERIFICAÇÃO
// ==========================================

export type AIConsentStatus =
  | "authorized"
  | "invalid_session"
  | "consent_required";

// ==========================================
// 3. VERIFICAR ESTADO DA RESPOSTA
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
// 4. VERIFICAÇÃO REUTILIZÁVEL
// ==========================================

export async function verifyAIConsent(
  userId: string
): Promise<AIConsentStatus> {
  const parsedUserId =
    userIdSchema.safeParse(userId);

  if (!parsedUserId.success) {
    return "invalid_session";
  }

  const user = await prisma.user.findUnique({
    where: {
      id: parsedUserId.data,
    },

    select: {
      aiConsent: true,
      aiConsentAt: true,
      aiConsentVersion: true,
    },
  });

  if (!user) {
    return "invalid_session";
  }

  // ========================================
  // VALIDAR DATA DO CONSENTIMENTO
  // ========================================

  const consentTimestamp =
    user.aiConsentAt?.getTime();

  const hasValidConsentDate =
    consentTimestamp !== undefined &&
    Number.isFinite(consentTimestamp) &&
    consentTimestamp > 0 &&
    consentTimestamp <= Date.now();

  // ========================================
  // VALIDAR AUTORIZAÇÃO E VERSÃO
  // ========================================

  const hasValidConsent =
    user.aiConsent === true &&
    hasValidConsentDate &&
    user.aiConsentVersion ===
      AI_CONSENT_VERSION;

  return hasValidConsent
    ? "authorized"
    : "consent_required";
}

// ==========================================
// 5. MIDDLEWARE DE CONSENTIMENTO
// ==========================================

export async function aiConsentMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  // Não iniciar verificações quando
  // a resposta já estiver encerrada.

  if (isResponseClosed(res)) {
    return;
  }

  res.setHeader(
    "Cache-Control",
    "no-store"
  );

  // ========================================
  // 6. VERIFICAR AUTENTICAÇÃO
  // ========================================

  if (!req.userId) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });

    return;
  }

  let status: AIConsentStatus;

  // ========================================
  // 7. CONSULTAR CONSENTIMENTO
  // ========================================

  try {
    status = await verifyAIConsent(
      req.userId
    );
  } catch (error) {
    console.error(
      "[Assistente IA] Erro ao verificar consentimento.",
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

    res.status(503).json({
      code:
        "AI_CONSENT_SERVICE_UNAVAILABLE",

      message:
        "Não foi possível verificar sua autorização. " +
        "Tente novamente.",
    });

    return;
  }

  // Verificar se a conexão foi encerrada
  // durante a consulta ao banco.

  if (isResponseClosed(res)) {
    return;
  }

  // ========================================
  // 8. TRATAR SESSÃO INVÁLIDA
  // ========================================

  if (status === "invalid_session") {
    res.status(401).json({
      message: "Sessão inválida.",
    });

    return;
  }

  // ========================================
  // 9. TRATAR CONSENTIMENTO INVÁLIDO
  // ========================================

  if (status === "consent_required") {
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

  // ========================================
  // 10. LIBERAR SOMENTE AUTORIZAÇÃO VÁLIDA
  // ========================================

  if (status !== "authorized") {
    res.status(503).json({
      code:
        "AI_CONSENT_SERVICE_UNAVAILABLE",

      message:
        "Não foi possível confirmar sua autorização.",
    });

    return;
  }

  // ========================================
  // 11. PROSSEGUIR COM A REQUISIÇÃO
  // ========================================

  if (isResponseClosed(res)) {
    return;
  }

  next();
}
