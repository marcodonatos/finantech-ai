
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

import {
  configureTestEnvironment,
} from "./testEnvironment";

// ==========================================
// FINANTECH AI - SAFE TEST PRISMA EXECUTOR
// ==========================================

// ==========================================
// 1. COMANDOS PERMITIDOS
// ==========================================

const allowedCommands = [
  "validate",
  "migrate status",
  "migrate deploy",
] as const;

type AllowedCommand =
  (typeof allowedCommands)[number];

// ==========================================
// 2. VALIDAR COMANDO
// ==========================================

function isAllowedCommand(
  command: string
): command is AllowedCommand {
  return allowedCommands.some(
    (allowed) => allowed === command
  );
}

// ==========================================
// 3. EXECUTAR PRISMA
// ==========================================

function main(): void {
  const command = process.argv
    .slice(2)
    .join(" ")
    .trim();

  if (!isAllowedCommand(command)) {
    console.error(
      "[Prisma Test] Comando não permitido."
    );

    console.error(
      "Comandos disponíveis:"
    );

    for (const allowed of allowedCommands) {
      console.error(`- ${allowed}`);
    }

    process.exitCode = 1;

    return;
  }

  // ========================================
  // 4. VALIDAR AMBIENTE ISOLADO
  // ========================================

  configureTestEnvironment();

  // ========================================
  // 5. LOCALIZAR PRISMA CLI
  // ========================================

  const backendDirectory = process.cwd();

  const prismaCli = resolve(
    backendDirectory,
    "node_modules",
    "prisma",
    "build",
    "index.js"
  );

  const prismaConfig = resolve(
    backendDirectory,
    "prisma7.config.ts"
  );

  if (!existsSync(prismaCli)) {
    throw new Error(
      "Prisma CLI não encontrado."
    );
  }

  if (!existsSync(prismaConfig)) {
    throw new Error(
      "Configuração do Prisma não encontrada."
    );
  }

  // ========================================
  // 6. PREPARAR AMBIENTE DO PROCESSO
  // ========================================

  const childEnvironment = {
    ...process.env,
  };

  // Impede configurações externas do dotenv
  // de sobrescreverem o ambiente validado.

  for (const key of Object.keys(
    childEnvironment
  )) {
    if (
      key.toUpperCase().startsWith(
        "DOTENV_CONFIG_"
      ) ||
      key.toUpperCase() === "NODE_OPTIONS"
    ) {
      delete childEnvironment[key];
    }
  }

  childEnvironment.NODE_ENV = "test";

  childEnvironment.DOTENV_CONFIG_OVERRIDE =
    "false";

  childEnvironment.DOTENV_CONFIG_PATH =
    resolve(backendDirectory, ".env.test");

  childEnvironment.GEMINI_API_KEY = "";

  // ========================================
  // 7. EXECUTAR COMANDO AUTORIZADO
  // ========================================

  console.log(
    "[Prisma Test] Ambiente validado."
  );

  console.log(
    `[Prisma Test] Executando: ${command}`
  );

  const result = spawnSync(
    process.execPath,

    [
      prismaCli,
      ...command.split(" "),
      "--config",
      prismaConfig,
    ],

    {
      cwd: backendDirectory,

      env: childEnvironment,

      stdio: "inherit",

      shell: false,

      windowsHide: true,
    }
  );

  // ========================================
  // 8. VALIDAR RESULTADO
  // ========================================

  if (result.error) {
    throw new Error(
      "Não foi possível iniciar o Prisma CLI."
    );
  }

  if (result.signal) {
    throw new Error(
      "Execução do Prisma interrompida."
    );
  }

  if (result.status !== 0) {
    console.error(
      "[Prisma Test] Comando finalizado " +
      "com status diferente de zero."
    );

    process.exitCode = result.status ?? 1;

    return;
  }

  console.log(
    "[Prisma Test] Comando concluído."
  );
}

// ==========================================
// 9. TRATAMENTO DE ERROS
// ==========================================

try {
  main();
} catch (error: unknown) {
  const message =
    error instanceof Error &&
    error.message.startsWith(
      "[Ambiente de testes]"
    )
      ? error.message
      : "Não foi possível executar " +
        "o Prisma com segurança.";

  console.error(
    `[Prisma Test] ${message}`
  );

  process.exitCode = 1;
}
