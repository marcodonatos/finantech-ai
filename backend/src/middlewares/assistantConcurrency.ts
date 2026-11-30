import type { Response, NextFunction } from "express";
import type { AuthRequest } from "./authMiddleware";

const activeRequests = new Set<string>();

export function assistantConcurrency(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  const userId = req.userId;
  if (!userId) {
    res.status(401).json({ message: "Usuário não autenticado." });
    return;
  }
  if (activeRequests.has(userId)) {
    res.status(429).json({
      code: "AI_REQUEST_IN_PROGRESS",
      message: "Você já possui uma pergunta em processamento. Aguarde a resposta.",
    });
    return;
  }
  activeRequests.add(userId);
  // A rota libera o bloqueio no finally, inclusive após desconexão.
  next();
}

export function releaseAssistantRequest(userId: string): void {
  activeRequests.delete(userId);
}
