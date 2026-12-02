
import type {
  Response,
  NextFunction,
} from "express";

import { z } from "zod";

import { prisma } from "../lib/prisma";

import { TERMS_VERSION } from "../config/terms";

import type {
  AuthRequest,
} from "./authMiddleware";

const userIdSchema = z.uuid();

// ==========================================
// VALIDAÇÃO DO ACEITE DOS TERMOS DE USO
// ==========================================

export async function termsMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  res.setHeader("Cache-Control", "no-store");

  // ==========================================
  // 1. VALIDAR USUÁRIO AUTENTICADO
  // ==========================================

  const parsedUserId = userIdSchema.safeParse(
    req.userId
  );

  if (!parsedUserId.success) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });

    return;
  }

  try {
    // ==========================================
    // 2. CONSULTAR ACEITE NO BANCO DE DADOS
    // ==========================================

    const user = await prisma.user.findUnique({
      where: {
        id: parsedUserId.data,
      },

      select: {
        termsAccepted: true,
        termsAcceptedAt: true,
        termsAcceptedVersion: true,
      },
    });

    if (!user) {
      res.status(401).json({
        message: "Sessão inválida.",
      });

      return;
    }

    // ==========================================
    // 3. VALIDAR DATA DO ACEITE
    // ==========================================

    const acceptedAt =
      user.termsAcceptedAt?.getTime();

    const validDate =
      typeof acceptedAt === "number" &&
      Number.isFinite(acceptedAt) &&
      acceptedAt > 0 &&
      acceptedAt <= Date.now();

    // ==========================================
    // 4. VALIDAR VERSÃO DOS TERMOS
    // ==========================================

    const hasValidAcceptance =
      user.termsAccepted === true &&
      validDate &&
      user.termsAcceptedVersion === TERMS_VERSION;

    if (!hasValidAcceptance) {
      res.status(403).json({
        code: "TERMS_ACCEPTANCE_REQUIRED",

        message:
          "Você precisa aceitar a versão vigente dos Termos de Uso para acessar este recurso.",

        currentVersion: TERMS_VERSION,
      });

      return;
    }
  } catch (error) {
    console.error(
      "Falha na validação dos Termos de Uso:",
      {
        name:
          error instanceof Error
            ? error.name
            : "UnknownError",
      }
    );

    res.status(500).json({
      message:
        "Não foi possível verificar o aceite dos Termos de Uso.",
    });

    return;
  }

  // ==========================================
  // 5. LIBERAR ACESSO AO RECURSO
  // ==========================================

  next();
}
