
import "dotenv/config";

import { defineConfig, env } from "prisma/config";

// ==========================================
// FINANTECH AI - PRISMA CONFIG
// ==========================================

export default defineConfig({
  // Schema principal do banco de dados.
  schema: "prisma/schema.prisma",

  // Diretório das migrations versionadas.
  migrations: {
    path: "prisma/migrations",
  },

  // Conexão direta utilizada pelo Prisma CLI.
  // Credenciais fornecidas pelo ambiente.
  datasource: {
    url: env("DATABASE_URL_UNPOOLED"),
  },
});
