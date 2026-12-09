
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";

import { prisma } from "../lib/prisma";
import { TERMS_VERSION } from "../config/terms";

import {
  authMiddleware,
  type AuthRequest,
} from "../middlewares/authMiddleware";

const router = Router();

const BCRYPT_ROUNDS = 12;

// Hash auxiliar para reduzir diferenças de tempo
// entre contas existentes e inexistentes.
const dummyPasswordHash = bcrypt.hashSync(
  "finantech-dummy-password",
  BCRYPT_ROUNDS
);


// ==========================================
// 1. VALIDAÇÃO DOS DADOS
// ==========================================

const MAX_PASSWORD_BYTES = 72;

const MIN_PASSWORD_LENGTH = 8;

const emailSchema = z
  .string()
  .trim()
  .max(254)
  .pipe(z.email())
  .transform((email) => email.toLowerCase());

// ==========================================
// VALIDAÇÃO COMPARTILHADA DE SENHAS
// ==========================================

const passwordSchema = z
  .string()
  .min(1)
  .max(MAX_PASSWORD_BYTES)
  .refine(
    (password) =>
      Buffer.byteLength(password, "utf8") <=
      MAX_PASSWORD_BYTES,
    {
      message:
        "A senha deve possuir no máximo 72 bytes.",
    }
  );

// ==========================================
// SCHEMA DE CADASTRO
// ==========================================

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(100),

    email: emailSchema,

    password: passwordSchema.refine(
      (password) =>
        password.length >= MIN_PASSWORD_LENGTH,
      {
        message:
          "A senha deve possuir no mínimo 8 caracteres.",
      }
    ),

    termsAccepted: z.literal(true),

    termsAcceptedVersion: z.literal(
      TERMS_VERSION
    ),
  })
  .strict();

// ==========================================
// SCHEMA DE LOGIN
// ==========================================

const loginSchema = z
  .object({
    email: emailSchema,

    password: passwordSchema,
  })
  .strict();

// ==========================================
// 2. CONFIGURAÇÃO DO JWT
// ==========================================

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error(
      "JWT_SECRET ausente ou insuficiente."
    );
  }

  return secret;
}

function createToken(userId: string): string {
  return jwt.sign({}, getJwtSecret(), {
    subject: userId,
    expiresIn: "1h",
    algorithm: "HS256",
  });
}

// ==========================================
// 3. PROTEÇÃO CONTRA CACHE
// ==========================================

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// ==========================================
// 4. VERSÃO ATUAL DOS TERMOS
// ==========================================

router.get("/terms-version", (_req, res) => {
  res.status(200).json({
    currentVersion: TERMS_VERSION,
  });
});

// ==========================================
// 5. CADASTRO DE USUÁRIO
// ==========================================

router.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);

  if (!parsed.success) {
    const invalidTerms = parsed.error.issues.some(
      (issue) =>
        issue.path[0] === "termsAccepted" ||
        issue.path[0] === "termsAcceptedVersion"
    );

    if (invalidTerms) {
      res.status(400).json({
        code: "TERMS_ACCEPTANCE_REQUIRED",
        message:
          "Você precisa aceitar a versão vigente dos Termos de Uso para criar sua conta.",
        currentVersion: TERMS_VERSION,
      });

      return;
    }

    res.status(400).json({
      message: "Dados de cadastro inválidos.",
      errors: parsed.error.flatten(),
    });

    return;
  }

  const { name, email, password } = parsed.data;

  try {
    // Valida a configuração antes de criar a conta.
    getJwtSecret();

    const existingUser = await prisma.user.findUnique({
      where: { email },

      select: {
        id: true,
      },
    });

    if (existingUser) {
      res.status(409).json({
        message: "Este e-mail já está cadastrado.",
      });

      return;
    }

    const passwordHash = await bcrypt.hash(
      password,
      BCRYPT_ROUNDS
    );

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: passwordHash,

        // Registro do aceite no servidor
        termsAccepted: true,
        termsAcceptedAt: new Date(),
        termsAcceptedVersion: TERMS_VERSION,
      },

      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,

        termsAccepted: true,
        termsAcceptedAt: true,
        termsAcceptedVersion: true,
      },
    });

    const token = createToken(user.id);

    res.status(201).json({
      user,
      token,
    });
  } catch (error) {
    // Proteção contra cadastros simultâneos
    // utilizando o mesmo e-mail.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      res.status(409).json({
        message: "Este e-mail já está cadastrado.",
      });

      return;
    }

    console.error("Falha no cadastro:", {
      name:
        error instanceof Error
          ? error.name
          : "UnknownError",
    });

    res.status(500).json({
      message: "Não foi possível concluir o cadastro.",
    });
  }
});

// ==========================================
// 6. LOGIN
// ==========================================

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: "Dados de login inválidos.",
    });

    return;
  }

  const { email, password } = parsed.data;

  try {
    const user = await prisma.user.findUnique({
      where: { email },

      select: {
        id: true,
        name: true,
        email: true,
        password: true,

        termsAccepted: true,
        termsAcceptedAt: true,
        termsAcceptedVersion: true,
      },
    });

    const passwordHash =
      user?.password ?? dummyPasswordHash;

    const validPassword = await bcrypt.compare(
      password,
      passwordHash
    );

    if (!user || !validPassword) {
      res.status(401).json({
        message: "E-mail ou senha inválidos.",
      });

      return;
    }

    const token = createToken(user.id);

    res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,

        termsAccepted: user.termsAccepted,
        termsAcceptedAt: user.termsAcceptedAt,
        termsAcceptedVersion:
          user.termsAcceptedVersion,
      },

      token,
    });
  } catch (error) {
    console.error("Falha no login:", {
      name:
        error instanceof Error
          ? error.name
          : "UnknownError",
    });

    res.status(500).json({
      message: "Não foi possível realizar o login.",
    });
  }
});

// ==========================================
// 7. CONSULTA DO USUÁRIO AUTENTICADO
// ==========================================

router.get(
  "/me",
  authMiddleware,
  async (req: AuthRequest, res) => {
    if (!req.userId) {
      res.status(401).json({
        message: "Usuário não autenticado.",
      });

      return;
    }

    try {
      const user = await prisma.user.findUnique({
        where: {
          id: req.userId,
        },

        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,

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

      res.status(200).json({
        user,
      });
    } catch (error) {
      console.error("Falha ao consultar usuário:", {
        name:
          error instanceof Error
            ? error.name
            : "UnknownError",
      });

      res.status(500).json({
        message: "Não foi possível consultar o usuário.",
      });
    }
  }
);

export default router;
