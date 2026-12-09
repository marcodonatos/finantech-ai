
import "dotenv/config";

import app from "./app";
import { prisma } from "./lib/prisma";

// ==========================================
// 1. CONFIGURAÇÃO DO SERVIDOR
// ==========================================

const PORT = Number(process.env.PORT ?? 3001);

const HOST = "0.0.0.0";

const NODE_ENV =
  process.env.NODE_ENV || "development";

const SERVER_CONFIG = {
  requestTimeout: 60_000,

  headersTimeout: 15_000,

  keepAliveTimeout: 5_000,

  shutdownTimeout: 40_000,
} as const;

// ==========================================
// 2. VALIDAÇÃO DA PORTA
// ==========================================

if (
  !Number.isInteger(PORT) ||
  PORT < 1 ||
  PORT > 65535
) {
  console.error(
    "[Servidor] Porta inválida."
  );

  process.exit(1);
}

// ==========================================
// 3. INICIALIZAÇÃO DO SERVIDOR
// ==========================================

const server = app.listen(PORT, HOST, () => {
  console.log(
    "=========================================="
  );

  console.log("🚀 FinanTech AI API iniciada");

  console.log(`Ambiente: ${NODE_ENV}`);

  console.log(`Porta: ${PORT}`);

  console.log(`Host: ${HOST}`);

  console.log(
    "=========================================="
  );
});

// ==========================================
// 4. CONFIGURAÇÃO DOS TIMEOUTS HTTP
// ==========================================

server.requestTimeout =
  SERVER_CONFIG.requestTimeout;

server.headersTimeout =
  SERVER_CONFIG.headersTimeout;

server.keepAliveTimeout =
  SERVER_CONFIG.keepAliveTimeout;

// ==========================================
// 5. CONTROLE DE ENCERRAMENTO
// ==========================================

let isShuttingDown = false;

let shutdownExitCode = 0;

// ==========================================
// 6. ENCERRAMENTO SEGURO
// ==========================================

function shutdown(
  reason: string,
  exitCode = 0
): void {
  // Preserva falhas ocorridas durante
  // um encerramento já iniciado.
  shutdownExitCode = Math.max(
    shutdownExitCode,
    exitCode
  );

  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(
    `[Servidor] Encerramento iniciado: ${reason}`
  );

  // Limite máximo para encerramento.
  const forceShutdown = setTimeout(() => {
    console.error(
      "[Servidor] Tempo limite de encerramento atingido."
    );

    // Encerra conexões HTTP remanescentes.
    server.closeAllConnections();

    process.exit(1);
  }, SERVER_CONFIG.shutdownTimeout);

  // Impede novas conexões e aguarda
  // as requisições HTTP em andamento.
  server.close(async (error) => {
    if (error) {
      console.error(
        "[Servidor] Falha ao encerrar conexões HTTP."
      );

      shutdownExitCode = 1;
    }

    try {
      await prisma.$disconnect();

      console.log(
        "[Banco de dados] Prisma desconectado."
      );
    } catch {
      console.error(
        "[Banco de dados] Falha ao desconectar Prisma."
      );

      shutdownExitCode = 1;
    } finally {
      clearTimeout(forceShutdown);

      console.log(
        "[Servidor] Encerramento concluído."
      );

      process.exit(shutdownExitCode);
    }
  });

  // Encerra conexões HTTP ociosas.
  server.closeIdleConnections();
}

// ==========================================
// 7. SINAIS DO SISTEMA
// ==========================================

process.on("SIGTERM", () => {
  shutdown("SIGTERM");
});

process.on("SIGINT", () => {
  shutdown("SIGINT");
});

// ==========================================
// 8. TRATAMENTO DE FALHAS HTTP
// ==========================================

server.on("error", () => {
  console.error(
    "[Servidor] Falha no servidor HTTP."
  );

  shutdown("SERVER_ERROR", 1);
});

// ==========================================
// 9. PROMISES SEM TRATAMENTO
// ==========================================

process.on("unhandledRejection", () => {
  console.error(
    "[Servidor] Promise rejeitada sem tratamento."
  );

  shutdown("UNHANDLED_REJECTION", 1);
});

// ==========================================
// 10. EXCEÇÕES NÃO TRATADAS
// ==========================================

process.on("uncaughtException", () => {
  console.error(
    "[Servidor] Exceção não tratada."
  );

  // Uma exceção não tratada pode deixar
  // o processo em um estado inconsistente.
  // Não devemos continuar operando.
  process.exit(1);
});
