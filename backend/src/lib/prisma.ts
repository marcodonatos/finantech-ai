
import "dotenv/config";

import { PrismaClient } from "../generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";

// ==========================================
// FINANTECH AI - DATABASE CONNECTION
// ==========================================

const connectionString = process.env.DATABASE_URL?.trim();

if (!connectionString) {
  throw new Error(
    "DATABASE_URL não foi configurada no ambiente."
  );
}

// Validação da URL do banco de dados.
function validateDatabaseUrl(value: string): void {
  let databaseUrl: URL;

  try {
    databaseUrl = new URL(value);
  } catch {
    throw new Error(
      "DATABASE_URL possui um formato inválido."
    );
  }

  const allowedProtocols = [
    "postgresql:",
    "postgres:",
  ];

  if (!allowedProtocols.includes(databaseUrl.protocol)) {
    throw new Error(
      "DATABASE_URL deve utilizar o protocolo PostgreSQL."
    );
  }

  if (
    !databaseUrl.hostname ||
    !databaseUrl.pathname ||
    databaseUrl.pathname === "/"
  ) {
    throw new Error(
      "DATABASE_URL possui uma configuração incompleta."
    );
  }
}

validateDatabaseUrl(connectionString);

// ==========================================
// NEON ADAPTER
// ==========================================

const adapter = new PrismaNeon({
  connectionString,
});

// ==========================================
// SHARED PRISMA CLIENT
// ==========================================

export const prisma = new PrismaClient({
  adapter,
});
