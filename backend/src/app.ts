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
import subscriptionRoutes from "./routes/subscriptionRoutes";
import paymentRoutes from "./routes/paymentRoutes";
import stripeWebhookRoutes from "./routes/stripeWebhookRoutes";

const app = express();

const isProduction =
  process.env.NODE_ENV === "production";

// ==========================================
// 1. CONFIGURAÇÃO DO PROXY REVERSO
// ==========================================

const trustProxyHops =
  process.env.TRUST_PROXY_HOPS?.trim();

if (isProduction && !trustProxyHops) {
  throw new Error(
    "TRUST_PROXY_HOPS deve ser configurada em produção."
  );
}

const proxyValue = trustProxyHops ?? "0";

if (!/^\d+$/.test(proxyValue)) {
  throw new Error(
    "TRUST_PROXY_HOPS deve ser um número inteiro não negativo."
  );
}

const proxyHops = Number(proxyValue);

if (!Number.isSafeInteger(proxyHops)) {
  throw new Error(
    "TRUST_PROXY_HOPS inválido."
  );
}

app.set("trust proxy", proxyHops);

// ==========================================
// 2. SEGURANÇA DOS CABEÇALHOS HTTP
// ==========================================

app.disable("x-powered-by");

app.use(helmet());

// Impede o armazenamento de respostas da API
// em caches HTTP do navegador e intermediários.
app.use("/api", (_req, res, next) => {
  res.setHeader(
    "Cache-Control",
    "no-store"
  );

  next();
});

// ==========================================
// 3. CONFIGURAÇÃO DO CORS
// ==========================================

const configuredOrigins = (
  process.env.FRONTEND_URL || ""
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (
  isProduction &&
  configuredOrigins.length === 0
) {
  throw new Error(
    "FRONTEND_URL deve ser configurada em produção."
  );
}

for (const origin of configuredOrigins) {
  let parsedOrigin: URL;

  try {
    parsedOrigin = new URL(origin);
  } catch {
    throw new Error(
      "FRONTEND_URL contém uma origem inválida."
    );
  }

  const validProtocol =
    parsedOrigin.protocol === "http:" ||
    parsedOrigin.protocol === "https:";

  if (
    !validProtocol ||
    parsedOrigin.origin !== origin
  ) {
    throw new Error(
      "FRONTEND_URL deve conter apenas origens HTTP ou HTTPS válidas."
    );
  }

  if (
    isProduction &&
    parsedOrigin.protocol !== "https:"
  ) {
    throw new Error(
      "FRONTEND_URL deve utilizar HTTPS em produção."
    );
  }
}

const allowedOrigins = new Set([
  ...configuredOrigins,

  ...(!isProduction
    ? [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:4173",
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
// 4. VERIFICAÇÃO DA API
// ==========================================

app.get("/api/health", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");

  res.status(200).json({
    status: "ok",
    message: "FinanTech AI API funcionando!",
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// STRIPE WEBHOOK
// ==========================================

app.use(
  "/api/payments/webhook",

  express.raw({
    type: "application/json",
    limit: "256kb",
    inflate: false,
  }),

  stripeWebhookRoutes
);

// ==========================================
// 5. LIMITADOR GERAL DA API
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

app.use("/api", apiLimiter);

// ==========================================
// 6. PROTEÇÃO DA AUTENTICAÇÃO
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

app.post("/api/auth/login", authLimiter);

app.post("/api/auth/register", authLimiter);

// ==========================================
// 7. PROCESSAMENTO JSON
// ==========================================

app.use(
  express.json({
    limit: "100kb",
  })
);

// ==========================================
// 8. ROTAS DE AUTENTICAÇÃO
// ==========================================

app.use("/api/auth", authRoutes);

// ==========================================
// 9. ROTAS DOS TERMOS DE USO
// ==========================================

app.use("/api/terms", termsRoutes);

// ==========================================
// 10. GERENCIAMENTO DA CONTA E PRIVACIDADE
// ==========================================

app.use("/api/account", accountRoutes);

// ==========================================
// GERENCIAMENTO DE ASSINATURAS
// ==========================================

app.use(
  "/api/subscription",
  subscriptionRoutes
);

app.use("/api/payments", paymentRoutes);

// ==========================================
// 11. ROTAS FINANCEIRAS
// ==========================================

app.use(
  "/api/transactions",
  transactionRoutes
);

app.use("/api/goals", goalRoutes);

app.use("/api/budgets", budgetRoutes);

app.use(
  "/api/investments",
  investmentRoutes
);

// ==========================================
// 12. CONSENTIMENTO E ASSISTENTE IA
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
// 13. VERIFICAÇÃO DO BANCO DE DADOS
// ==========================================

const dbHealthLimiter = rateLimit({
  windowMs: 60 * 1000,

  limit: 10,

  standardHeaders: "draft-7",

  legacyHeaders: false,

  message: {
    message:
      "Limite de verificações atingido. Tente novamente mais tarde.",
  },
});

app.get(
  "/api/db-health",
  dbHealthLimiter,
  async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;

      if (
        res.destroyed ||
        res.writableEnded ||
        res.headersSent
      ) {
        return;
      }

      res.status(200).json({
        status: "ok",
      });
    } catch {
      console.error(
        "Falha na verificação do banco de dados."
      );

      if (
        res.destroyed ||
        res.writableEnded ||
        res.headersSent
      ) {
        return;
      }

      res.status(503).json({
        status: "unavailable",
      });
    }
  }
);

// ==========================================
// 14. TRATAMENTO DE ROTAS INEXISTENTES
// ==========================================

app.use((_req, res) => {
  res.status(404).json({
    message: "Rota não encontrada.",
  });
});

// ==========================================
// 15. TRATAMENTO GLOBAL DE ERROS
// ==========================================

const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  next
) => {
  if (
    res.destroyed ||
    res.writableEnded
  ) {
    return;
  }

  if (res.headersSent) {
    next(error);
    return;
  }

  const rawStatus =
    error?.status ??
    error?.statusCode ??
    500;

  const status =
    typeof rawStatus === "number" &&
    Number.isInteger(rawStatus) &&
    rawStatus >= 400 &&
    rawStatus <= 599
      ? rawStatus
      : 500;

  const clientErrors: Record<number, string> = {
    400: "Requisição inválida.",

    401: "Autenticação necessária.",

    403: "Acesso não autorizado.",

    404: "Rota não encontrada.",

    405: "Método não permitido.",

    409: "Não foi possível concluir a operação devido a um conflito.",

    413: "O tamanho da requisição excede o limite permitido.",

    415: "Formato de requisição não suportado.",

    422: "Não foi possível processar a requisição.",

    429: "Muitas requisições. Tente novamente mais tarde.",
  };

  const clientMessage = clientErrors[status];

  if (clientMessage) {
    res.status(status).json({
      message: clientMessage,
    });

    return;
  }

  console.error("Erro interno da API:", {
    status,
  });

  if (status === 503) {
    res.status(503).json({
      message:
        "Serviço temporariamente indisponível.",
    });

    return;
  }

  if (status === 504) {
    res.status(504).json({
      message:
        "O tempo limite da operação foi excedido.",
    });

    return;
  }

  res.status(500).json({
    message:
      "Ocorreu um erro interno. Tente novamente mais tarde.",
  });
};

// ==========================================
// 16. REGISTRO DO MIDDLEWARE DE ERROS
// ==========================================

app.use(errorHandler);

export default app;