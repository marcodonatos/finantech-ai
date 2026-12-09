
import express, {
  type ErrorRequestHandler,
} from "express";

import helmet from "helmet";

import { createServer } from "node:http";
import { createRequire } from "node:module";

import type { AddressInfo } from "node:net";

import {
  configureTestEnvironment,
} from "./testEnvironment";

import {
  createMockAssistantProvider,
} from "./assistantProvider.mock";

import type {
  AssistantRouterTestOptions,
} from "../src/routes/assistantRoutes";

// ==========================================
// FINANTECH AI - HTTP TEST SERVER
// ==========================================

type MockOptions = Parameters<
  typeof createMockAssistantProvider
>[0];

type MockProvider = ReturnType<
  typeof createMockAssistantProvider
>;

export interface TestServer {
  readonly baseUrl: string;

  readonly port: number;

  readonly provider: MockProvider;

  close(): Promise<void>;
}

// ==========================================
// 1. INICIAR SERVIDOR DE TESTES
// ==========================================

export async function startTestServer(
  options?: MockOptions,

  routerTestOptions?: AssistantRouterTestOptions
): Promise<TestServer> {

  // Validar antes de importar as rotas
  // que utilizam o Prisma.

  configureTestEnvironment();

  if (
    process.env.NODE_ENV !== "test" ||
    process.env.GEMINI_API_KEY !== ""
  ) {
    throw new Error(
      "[Test Server] Ambiente nao autorizado."
    );
  }

 // ========================================
// 2. CARREGAMENTO CONTROLADO DAS ROTAS
// ========================================

const requireRoute = createRequire(__filename);

const {
  createAssistantRouter,
}: typeof import("../src/routes/assistantRoutes") =
  requireRoute("../src/routes/assistantRoutes");

const {
  default: termsRoutes,
}: typeof import("../src/routes/termsRoutes") =
  requireRoute("../src/routes/termsRoutes");

const {
  default: aiConsentRoutes,
}: typeof import("../src/routes/aiConsentRoutes") =
  requireRoute("../src/routes/aiConsentRoutes");

if (
  typeof createAssistantRouter !== "function" ||
  typeof termsRoutes !== "function" ||
  typeof aiConsentRoutes !== "function"
) {
  throw new Error(
    "[Test Server] Exportacao de rota invalida."
  );
}

  // ========================================
  // 3. PROVEDOR SIMULADO
  // ========================================

  const provider =
    createMockAssistantProvider(options);

  // ========================================
  // 4. CONFIGURAÇÃO DO EXPRESS
  // ========================================

  const app = express();

  app.disable("x-powered-by");

  app.set("trust proxy", false);

  app.use(helmet());

  app.use("/api", (_req, res, next) => {
    res.setHeader(
      "Cache-Control",
      "no-store"
    );

    next();
  });

  app.use(
    express.json({
      limit: "100kb",
    })
  );

  // ========================================
  // 5. HEALTH CHECK
  // ========================================

  app.get("/api/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      environment: "test",
    });
  });

  // ========================================
  // 6. ROTAS REAIS DA APLICAÇÃO
  // ========================================

  // Termos de Uso

  app.use(
    "/api/terms",
    termsRoutes
  );

  // Consentimento da Inteligência Artificial

  app.use(
    "/api/ai-consent",
    aiConsentRoutes
  );

  // Assistente com provedor simulado
  // e sincronização opcional de testes.

  app.use(
    "/api/assistant",
    createAssistantRouter(
      provider,
      routerTestOptions
    )
  );

  // ========================================
  // 7. ROTAS INEXISTENTES
  // ========================================

  app.use((_req, res) => {
    res.status(404).json({
      message: "Rota nao encontrada.",
    });
  });

  // ========================================
  // 8. TRATAMENTO DE ERROS
  // ========================================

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
      error?.statusCode;

    const status =
      typeof rawStatus === "number" &&
      Number.isInteger(rawStatus) &&
      rawStatus >= 400 &&
      rawStatus <= 599
        ? rawStatus
        : 500;

    res.status(status).json({
      message:
        status === 413
          ? "Requisicao excede o limite permitido."
          : status === 400
            ? "Requisicao invalida."
            : "Nao foi possivel processar a requisicao.",
    });
  };

  app.use(errorHandler);

  // ========================================
  // 9. SERVIDOR HTTP
  // ========================================

  const server = createServer(app);

  server.requestTimeout = 60_000;

  server.headersTimeout = 15_000;

  server.keepAliveTimeout = 5_000;

  // ========================================
  // 10. PORTA DINÂMICA E LOOPBACK
  // ========================================

  await new Promise<void>(
    (resolve, reject) => {
      const onError = () => {
        server.off("listening", onListening);

        reject(
          new Error(
            "[Test Server] Falha ao iniciar servidor."
          )
        );
      };

      const onListening = () => {
        server.off("error", onError);

        resolve();
      };

      server.once("error", onError);

      server.once("listening", onListening);

      server.listen(0, "127.0.0.1");
    }
  );

  const address =
    server.address() as AddressInfo | null;

  if (
    !address ||
    address.address !== "127.0.0.1" ||
    address.port <= 0
  ) {
    server.close();

    throw new Error(
      "[Test Server] Endereco invalido."
    );
  }

  const port = address.port;

  const baseUrl =
    `http://127.0.0.1:${port}`;

  // ========================================
  // 11. ENCERRAMENTO CONTROLADO
  // ========================================

  let closePromise: Promise<void> | undefined;

  function close(): Promise<void> {
    if (closePromise) {
      return closePromise;
    }

    closePromise = new Promise<void>(
      (resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(
              new Error(
                "[Test Server] Falha ao encerrar servidor."
              )
            );

            return;
          }

          resolve();
        });

        server.closeAllConnections();
      }
    );

    return closePromise;
  }

  // ========================================
  // 12. RETORNO DO SERVIDOR
  // ========================================

  return Object.freeze({
    baseUrl,

    port,

    provider,

    close,
  });
}
