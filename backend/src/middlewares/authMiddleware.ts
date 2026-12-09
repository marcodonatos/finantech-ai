
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import jwt from "jsonwebtoken";
import { z } from "zod";

import { prisma } from "../lib/prisma";

// ==========================================
// 1. INTERFACE DA REQUISIÇÃO AUTENTICADA
// ==========================================

export interface AuthRequest extends Request {
  userId?: string;
}

// ==========================================
// 2. VALIDAÇÃO DO PAYLOAD JWT
// ==========================================
const MAX_TOKEN_LIFETIME_SECONDS = 60 * 60;

const tokenPayloadSchema = z.object({
  sub: z.uuid(),

  iat: z.number().int().positive(),

  exp: z.number().int().positive(),
});

// ==========================================
// 3. MIDDLEWARE DE AUTENTICAÇÃO
// ==========================================

export async function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  // Evita armazenamento de respostas privadas.
  res.setHeader("Cache-Control", "no-store");

  // Garante que nenhuma identificação anterior
  // seja reutilizada.
  delete req.userId;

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

  // Identificador extraído do token validado.
  let userId: string;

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
        exp <= now ||
        exp - iat > MAX_TOKEN_LIFETIME_SECONDS
      ) {
      res.status(401).json({
        message: "Token inválido ou expirado.",
      });

      return;
    }

    userId = sub;

  } catch {
    res.status(401).json({
      message: "Token inválido ou expirado.",
    });

    return;
  }

  // ========================================
  // 8. VERIFICAR EXISTÊNCIA DO USUÁRIO
  // ========================================

  try {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },

      select: {
        id: true,
      },
    });

    if (
      res.destroyed ||
      res.writableEnded
    ) {
      return;
    }

    // Impede o acesso de contas excluídas,
    // mesmo quando o JWT ainda não expirou.

    if (!user) {
      res.status(401).json({
        code: "SESSION_INVALID",

        message:
          "Sessão inválida. Faça login novamente.",
      });

      return;
    }

    // Identifica o usuário somente após
    // confirmar sua existência no banco.

    req.userId = user.id;

  } catch (error) {
    // Não registra tokens, senhas ou
    // informações sensíveis do usuário.

    console.error(
      "Falha ao verificar usuário autenticado:",
      {
        name:
          error instanceof Error
            ? error.name
            : "UnknownError",
      }
    );
      if (
        res.destroyed ||
        res.writableEnded
      ) {
        return;
      }

    res.status(503).json({
      code: "AUTH_SERVICE_UNAVAILABLE",

      message:
        "Serviço de autenticação temporariamente indisponível.",
    });

    return;
  }

  // ========================================
  // 9. LIBERAÇÃO DA REQUISIÇÃO
  // ========================================

  if (
    res.destroyed ||
    res.writableEnded
  ) {
    return;
  }

  next();
}
