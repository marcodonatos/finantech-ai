
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import type { AuthRequest } from "./authMiddleware";

export const assistantMinuteLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,

  standardHeaders: "draft-7",
  legacyHeaders: false,

  keyGenerator: (req) => {
    const authReq = req as AuthRequest;

    return authReq.userId
      ? `user:${authReq.userId}`
      : `ip:${ipKeyGenerator(req.ip ?? "unknown")}`;
  },

  message: {
    message:
      "Você atingiu o limite de perguntas por minuto. Aguarde um momento e tente novamente.",
  },
});

export const assistantDailyLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: 30,

  standardHeaders: "draft-7",
  legacyHeaders: false,

  keyGenerator: (req) => {
    const authReq = req as AuthRequest;

    return authReq.userId
      ? `user:${authReq.userId}`
      : `ip:${ipKeyGenerator(req.ip ?? "unknown")}`;
  },

  message: {
    message:
      "Você atingiu o limite diário de perguntas ao Assistente IA. Tente novamente após a renovação do limite.",
  },
});
