
import type {
  Response,
  NextFunction,
} from "express";

import type { AuthRequest } from "./authMiddleware";

import { ASSISTANT_CONFIG } from "../config/assistantConfig";

// ==========================================
// 1. CONTROLE DE REQUISIÇÕES ATIVAS
// ==========================================

const activeRequests = new Map<string, number>();

let globalActiveRequests = 0;

// ==========================================
// 2. MIDDLEWARE DE CONCORRÊNCIA
// ==========================================

export function assistantConcurrency(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  const userId = req.userId;

  if (!userId) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });

    return;
  }

  const userActiveRequests =
    activeRequests.get(userId) ?? 0;

  // ========================================
  // LIMITE INDIVIDUAL
  // ========================================

  if (
    userActiveRequests >=
    ASSISTANT_CONFIG.maxConcurrentRequestsPerUser
  ) {
    res.status(429).json({
      code: "AI_REQUEST_IN_PROGRESS",

      message:
        "Você já possui uma pergunta em processamento. " +
        "Aguarde a resposta.",
    });

    return;
  }

  // ========================================
  // LIMITE GLOBAL
  // ========================================

  if (
    globalActiveRequests >=
    ASSISTANT_CONFIG.maxGlobalConcurrentRequests
  ) {
    res.status(429).json({
      code: "AI_SERVER_BUSY",

      message:
        "O Assistente IA está ocupado no momento. " +
        "Aguarde alguns instantes e tente novamente.",
    });

    return;
  }

  // ========================================
  // REGISTRAR REQUISIÇÃO
  // ========================================

  activeRequests.set(
    userId,
    userActiveRequests + 1
  );

  globalActiveRequests += 1;

  // A rota é responsável pela liberação
  // da requisição no bloco finally.

  next();
}

// ==========================================
// 3. LIBERAR REQUISIÇÃO
// ==========================================

export function releaseAssistantRequest(
  userId: string
): void {
  const userActiveRequests =
    activeRequests.get(userId) ?? 0;

  if (userActiveRequests === 0) {
    return;
  }

  if (userActiveRequests === 1) {
    activeRequests.delete(userId);
  } else {
    activeRequests.set(
      userId,
      userActiveRequests - 1
    );
  }

  globalActiveRequests = Math.max(
    0,
    globalActiveRequests - 1
  );
}
