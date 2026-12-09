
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

const requestReservations = new WeakMap<
  AuthRequest,
  string
>();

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

  // Impede o registro duplicado da mesma requisição.
  if (requestReservations.has(req)) {
    res.status(500).json({
      message:
        "Não foi possível processar a solicitação.",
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

  requestReservations.set(req, userId);

  // A liberação deve ocorrer no finally da rota,
  // após o encerramento do processamento.

  next();
}

// ==========================================
// 3. LIBERAR REQUISIÇÃO
// ==========================================

export function releaseAssistantRequest(
  req: AuthRequest
): void {
  const userId = requestReservations.get(req);

  // Requisição inexistente ou já liberada.
  if (!userId) {
    return;
  }

  // Impede que a mesma requisição seja liberada
  // mais de uma vez.
  requestReservations.delete(req);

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
