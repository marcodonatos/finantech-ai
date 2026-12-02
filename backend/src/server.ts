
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

const SHUTDOWN_TIMEOUT = 10_000;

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
// 4. ENCERRAMENTO SEGURO
// ==========================================

let isShuttingDown = false;

function shutdown(
  reason: string,
  exitCode = 0
): void {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(
    `[Servidor] Encerramento iniciado: ${reason}`
  );

  const forceShutdown = setTimeout(() => {
    console.error(
      "[Servidor] Tempo limite de encerramento atingido."
    );

    process.exit(1);
  }, SHUTDOWN_TIMEOUT);

  server.close(async (error) => {
    let finalExitCode = exitCode;

    if (error) {
      console.error(
        "[Servidor] Falha ao encerrar conexões HTTP."
      );

      finalExitCode = 1;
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

      finalExitCode = 1;
    } finally {
      clearTimeout(forceShutdown);

      console.log(
        "[Servidor] Encerramento concluído."
      );

      process.exit(finalExitCode);
    }
  });
}

// ==========================================
// 5. SINAIS DO SISTEMA
// ==========================================

process.on("SIGTERM", () => {
  shutdown("SIGTERM");
});

process.on("SIGINT", () => {
  shutdown("SIGINT");
});

// ==========================================
// 6. TRATAMENTO DE FALHAS
// ==========================================

server.on("error", (error) => {
  console.error(
    "[Servidor] Falha no servidor HTTP.",
    {
      name: error.name,
    }
  );

  shutdown("SERVER_ERROR", 1);
});

process.on("unhandledRejection", (reason) => {
  console.error(
    "[Servidor] Promise rejeitada sem tratamento.",
    {
      name:
        reason instanceof Error
          ? reason.name
          : "UnknownError",
    }
  );

  shutdown("UNHANDLED_REJECTION", 1);
});

process.on("uncaughtException", (error) => {
  console.error(
    "[Servidor] Exceção não tratada.",
    {
      name: error.name,
    }
  );

  shutdown("UNCAUGHT_EXCEPTION", 1);
});
