
import "dotenv/config";

import express, {
  type ErrorRequestHandler,
} from "express";

import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import { prisma } from "./lib/prisma";

import authRoutes from "./routes/authRoutes";
import transactionRoutes from "./routes/transactionRoutes";
import goalRoutes from "./routes/goalRoutes";
import budgetRoutes from "./routes/budgetRoutes";
import investmentRoutes from "./routes/investmentRoutes";
import assistantRoutes from "./routes/assistantRoutes";
import aiConsentRoutes from "./routes/aiConsentRoutes";
import termsRoutes from "./routes/termsRoutes";
import accountRoutes from "./routes/accountRoutes";

const app = express();

const isProduction =
  process.env.NODE_ENV === "production";

// ==========================================
// 1. SEGURANÇA DOS CABEÇALHOS HTTP
// ==========================================

app.disable("x-powered-by");

app.use(helmet());

// ==========================================
// 2. CONFIGURAÇÃO DO CORS
// ==========================================

const configuredOrigins = (
  process.env.FRONTEND_URL || ""
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = new Set([
  ...configuredOrigins,

  ...(!isProduction
    ? [
        "http://localhost:5173",
        "http://localhost:5174",
      ]
    : []),
]);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      const error = Object.assign(
        new Error("Origem não autorizada."),
        { status: 403 }
      );

      callback(error);
    },

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],

    exposedHeaders: [
      "RateLimit",
      "RateLimit-Policy",
      "Retry-After",
    ],
  })
);

// ==========================================
// 3. LIMITADOR GERAL DA API
// ==========================================

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,

  standardHeaders: "draft-7",
  legacyHeaders: false,

  message: {
    message:
      "Muitas requisições. Aguarde alguns minutos e tente novamente.",
  },
});

// ==========================================
// 4. PROTEÇÃO DA AUTENTICAÇÃO
// ==========================================

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,

  standardHeaders: "draft-7",
  legacyHeaders: false,

  skipSuccessfulRequests: true,

  message: {
    message:
      "Muitas tentativas de autenticação. Tente novamente em 15 minutos.",
  },
});

app.use("/api", apiLimiter);

// ==========================================
// 5. PROCESSAMENTO JSON
// ==========================================

app.use(
  express.json({
    limit: "100kb",
  })
);

// ==========================================
// 6. ROTAS DE AUTENTICAÇÃO
// ==========================================

app.use(
  "/api/auth",
  authLimiter,
  authRoutes
);

// ==========================================
// 7. ROTAS DOS TERMOS DE USO
// ==========================================

app.use(
  "/api/terms",
  termsRoutes
);

// ==========================================
// 7.1. GERENCIAMENTO DA CONTA E PRIVACIDADE
// ==========================================

app.use(
  "/api/account",
  accountRoutes
);

// ==========================================
// 8. ROTAS FINANCEIRAS
// ==========================================

app.use(
  "/api/transactions",
  transactionRoutes
);

app.use(
  "/api/goals",
  goalRoutes
);

app.use(
  "/api/budgets",
  budgetRoutes
);

app.use(
  "/api/investments",
  investmentRoutes
);

// ==========================================
// 9. CONSENTIMENTO E ASSISTENTE IA
// ==========================================

app.use(
  "/api/ai-consent",
  aiConsentRoutes
);

app.use(
  "/api/assistant",
  assistantRoutes
);

// ==========================================
// 10. VERIFICAÇÃO DA API
// ==========================================

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    message: "FinanTech AI API funcionando!",
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// 11. VERIFICAÇÃO DO BANCO DE DADOS
// ==========================================

app.get("/api/db-health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: "ok",
      database: "connected",
      message: "PostgreSQL conectado com sucesso!",
    });
  } catch {
    console.error(
      "Falha na verificação do banco de dados."
    );

    res.status(503).json({
      status: "error",
      database: "disconnected",
      message:
        "Não foi possível consultar o banco de dados.",
    });
  }
});

// ==========================================
// 12. TRATAMENTO DE ROTAS INEXISTENTES
// ==========================================

app.use((_req, res) => {
  res.status(404).json({
    message: "Rota não encontrada.",
  });
});

// ==========================================
// 13. TRATAMENTO GLOBAL DE ERROS
// ==========================================

const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  next
) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const status =
    error.status ?? error.statusCode ?? 500;

  if (status === 403) {
    res.status(403).json({
      message: "Acesso não autorizado.",
    });

    return;
  }

  if (status === 413) {
    res.status(413).json({
      message:
        "O tamanho da requisição excede o limite permitido.",
    });

    return;
  }

  if (status === 400) {
    res.status(400).json({
      message: "Requisição inválida.",
    });

    return;
  }

  console.error("Erro interno da API:", {
    name:
      error instanceof Error
        ? error.name
        : "UnknownError",
    status,
  });

  res.status(500).json({
    message:
      "Ocorreu um erro interno. Tente novamente mais tarde.",
  });
};



export default app;
