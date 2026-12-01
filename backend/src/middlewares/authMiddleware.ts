
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import jwt from "jsonwebtoken";
import { z } from "zod";

// ==========================================
// 1. INTERFACE DA REQUISIÇÃO AUTENTICADA
// ==========================================

export interface AuthRequest extends Request {
  userId?: string;
}

// ==========================================
// 2. VALIDAÇÃO DO PAYLOAD JWT
// ==========================================

const tokenPayloadSchema = z.object({
  sub: z.uuid(),

  iat: z.number().int().positive(),

  exp: z.number().int().positive(),
});

// ==========================================
// 3. MIDDLEWARE DE AUTENTICAÇÃO
// ==========================================

export function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  // Evita armazenamento de respostas privadas.
  res.setHeader("Cache-Control", "no-store");

  const authorization = req.headers.authorization;

  // ========================================
  // 4. VALIDAÇÃO DO BEARER TOKEN
  // ========================================

  if (!authorization) {
    res.status(401).json({
      message: "Token de autenticação não fornecido.",
    });

    return;
  }

  const match = authorization.match(
    /^Bearer\s+([^\s]+)$/i
  );

  if (!match) {
    res.status(401).json({
      message: "Formato de autenticação inválido.",
    });

    return;
  }

  const token = match[1];

  if (!token || token.length > 4096) {
    res.status(401).json({
      message: "Token inválido.",
    });

    return;
  }

  // ========================================
  // 5. VALIDAÇÃO DA CHAVE SECRETA
  // ========================================

  const secret = process.env.JWT_SECRET;

  if (
    !secret ||
    Buffer.byteLength(secret, "utf8") < 32
  ) {
    console.error(
      "Configuração JWT ausente ou insuficiente."
    );

    res.status(500).json({
      message: "Erro interno de autenticação.",
    });

    return;
  }

  // ========================================
  // 6. VERIFICAÇÃO DO TOKEN
  // ========================================

  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ["HS256"],

      ignoreExpiration: false,

      maxAge: "1h",
    });

    // ======================================
    // 7. VALIDAÇÃO DO PAYLOAD
    // ======================================

    const parsed =
      tokenPayloadSchema.safeParse(decoded);

    if (!parsed.success) {
      res.status(401).json({
        message: "Token inválido.",
      });

      return;
    }

    const { sub, iat, exp } = parsed.data;

    const now = Math.floor(Date.now() / 1000);

    if (
      iat > now ||
      exp <= iat ||
      exp <= now
    ) {
      res.status(401).json({
        message: "Token inválido ou expirado.",
      });

      return;
    }

    // ======================================
    // 8. IDENTIFICAÇÃO DO USUÁRIO
    // ======================================

    req.userId = sub;

  } catch {
    res.status(401).json({
      message: "Token inválido ou expirado.",
    });

    return;
  }

  // ========================================
  // 9. LIBERAÇÃO DA REQUISIÇÃO
  // ========================================

  next();
}
