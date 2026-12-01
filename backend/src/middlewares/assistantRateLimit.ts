
import {
  rateLimit,
  ipKeyGenerator,
} from "express-rate-limit";

import type { Request } from "express";

import type { AuthRequest } from "./authMiddleware";

import { ASSISTANT_CONFIG } from "../config/assistantConfig";

// ==========================================
// 1. CONFIGURAÇÕES DE TEMPO
// ==========================================

const ONE_MINUTE = 60 * 1000;

const ONE_DAY = 24 * 60 * 60 * 1000;

// ==========================================
// 2. IDENTIFICAÇÃO DO USUÁRIO
// ==========================================

function getRateLimitKey(req: Request): string {
  const authReq = req as AuthRequest;

  if (authReq.userId) {
    return `user:${authReq.userId}`;
  }

  return req.ip
    ? `ip:${ipKeyGenerator(req.ip)}`
    : "ip:unknown";
}

// ==========================================
// 3. LIMITE INDIVIDUAL POR MINUTO
// ==========================================

export const assistantMinuteLimiter = rateLimit({
  windowMs: ONE_MINUTE,

  limit: ASSISTANT_CONFIG.requestsPerMinute,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  identifier: "assistant-user-minute",

  keyGenerator: getRateLimitKey,

  message: {
    message:
      "Você atingiu o limite de perguntas por minuto. " +
      "Aguarde um momento e tente novamente.",
  },
});

// ==========================================
// 4. LIMITE INDIVIDUAL POR DIA
// ==========================================

export const assistantDailyLimiter = rateLimit({
  windowMs: ONE_DAY,

  limit: ASSISTANT_CONFIG.requestsPerDay,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  identifier: "assistant-user-day",

  keyGenerator: getRateLimitKey,

  message: {
    message:
      "Você atingiu o limite diário de perguntas ao Assistente IA. " +
      "Tente novamente após a renovação do limite.",
  },
});

// ==========================================
// 5. LIMITE GLOBAL POR MINUTO
// ==========================================

export const assistantGlobalMinuteLimiter = rateLimit({
  windowMs: ONE_MINUTE,

  limit: ASSISTANT_CONFIG.globalRequestsPerMinute,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  identifier: "assistant-global-minute",

  keyGenerator: () => "assistant:global:minute",

  message: {
    message:
      "O Assistente IA está recebendo muitas solicitações. " +
      "Aguarde um momento e tente novamente.",
  },
});

// ==========================================
// 6. LIMITE GLOBAL POR DIA
// ==========================================

export const assistantGlobalDailyLimiter = rateLimit({
  windowMs: ONE_DAY,

  limit: ASSISTANT_CONFIG.globalRequestsPerDay,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  identifier: "assistant-global-day",

  keyGenerator: () => "assistant:global:day",

  message: {
    message:
      "O limite diário de utilização do Assistente IA foi atingido. " +
      "Tente novamente após a renovação do limite.",
  },
});
