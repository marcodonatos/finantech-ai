
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { parse } from "dotenv";

// ==========================================
// 1. CONTRATO DO AMBIENTE
// ==========================================

export interface TestEnvironment {
  readonly databaseHost: string;
  readonly databaseName: string;
}

// ==========================================
// 2. FUNÇÕES AUXILIARES
// ==========================================

function fail(message: string): never {
  throw new Error(
    `[Ambiente de testes] ${message}`
  );
}

function required(
  values: Record<string, string>,
  key: string
): string {
  const value = values[key]?.trim();

  if (!value) {
    fail(`Variável obrigatória ausente: ${key}.`);
  }

  return value;
}

function parseDatabaseUrl(
  value: string
): URL {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    return fail("URL de banco inválida.");
  }

  if (
    !["postgres:", "postgresql:"].includes(
      url.protocol
    ) ||
    !url.hostname ||
    !url.username ||
    !url.password ||
    url.pathname.length <= 1
  ) {
    fail("Configuração PostgreSQL inválida.");
  }

  return url;
}

function normalizeHost(
  hostname: string
): string {
  return hostname
    .toLowerCase()
    .replace(/-pooler(?=\.)/, "");
}

function databaseName(url: URL): string {
  return decodeURIComponent(
    url.pathname.slice(1)
  );
}

function readEnvironment(
  filename: string
): Record<string, string> {
  try {
    return parse(
      readFileSync(
        resolve(process.cwd(), filename)
      )
    );
  } catch {
    return fail(
      `Não foi possível carregar ${filename}.`
    );
  }
}

// ==========================================
// 3. CONFIGURAR AMBIENTE DE TESTES
// ==========================================

export function configureTestEnvironment():
  TestEnvironment {
  if (process.env.NODE_ENV !== "test") {
    fail(
      "Execute com NODE_ENV=test."
    );
  }

  // Leitura explícita, sem carregar
  // automaticamente o .env normal.

  const testEnv =
    readEnvironment(".env.test");

  const normalEnv =
    readEnvironment(".env");

  // ========================================
  // 4. CONFIRMAR AMBIENTE
  // ========================================

  if (testEnv.NODE_ENV !== "test") {
    fail("NODE_ENV inválido no .env.test.");
  }

  if (
    testEnv.TEST_DATABASE_CONFIRMATION !==
    "finantech-tests"
  ) {
    fail("Banco de testes não confirmado.");
  }

  if (
    testEnv.ASSISTANT_ENABLED !== "true"
  ) {
    fail(
      "Assistente não habilitado para testes."
    );
  }

  if (
    testEnv.GEMINI_API_KEY?.trim()
  ) {
    fail(
      "A chave Gemini deve permanecer vazia."
    );
  }

  if (
    normalEnv.ASSISTANT_ENABLED !== "false"
  ) {
    fail(
      "Desabilite a IA no ambiente normal."
    );
  }

  // ========================================
  // 5. VALIDAR BANCO DE TESTES
  // ========================================

  const pooledUrl = required(
    testEnv,
    "DATABASE_URL"
  );

  const directUrl = required(
    testEnv,
    "DATABASE_URL_UNPOOLED"
  );

  const pooled =
    parseDatabaseUrl(pooledUrl);

  const direct =
    parseDatabaseUrl(directUrl);

  const expectedHost = normalizeHost(
    required(
      testEnv,
      "TEST_DATABASE_HOST"
    )
  );

  const pooledHost =
    normalizeHost(pooled.hostname);

  const directHost =
    normalizeHost(direct.hostname);

  if (
    pooledHost !== expectedHost ||
    directHost !== expectedHost
  ) {
    fail(
      "Endpoint diferente do banco autorizado."
    );
  }

  if (
    !expectedHost.endsWith(".neon.tech")
  ) {
    fail(
      "Endpoint Neon de testes inválido."
    );
  }

  if (
    databaseName(pooled) !==
    databaseName(direct)
  ) {
    fail(
      "As conexões apontam para bancos diferentes."
    );
  }

  // ========================================
  // 6. IMPEDIR USO DO BANCO NORMAL
  // ========================================

  for (const key of [
    "DATABASE_URL",
    "DATABASE_URL_UNPOOLED",
  ]) {
    const normalUrl =
      parseDatabaseUrl(
        required(normalEnv, key)
      );

    if (
      normalizeHost(normalUrl.hostname) ===
      expectedHost
    ) {
      fail(
        "O endpoint de testes coincide " +
        "com o ambiente normal."
      );
    }
  }

  // ========================================
  // 7. VALIDAR JWT EXCLUSIVO
  // ========================================

  const jwtSecret = required(
    testEnv,
    "JWT_SECRET"
  );

  if (
    Buffer.byteLength(
      jwtSecret,
      "utf8"
    ) < 32
  ) {
    fail(
      "JWT_SECRET de testes insuficiente."
    );
  }

  if (
    jwtSecret ===
    required(normalEnv, "JWT_SECRET")
  ) {
    fail(
      "O JWT_SECRET de testes deve ser exclusivo."
    );
  }

  // ========================================
  // 8. CONFIGURAR PROCESSO
  // ========================================

  // Somente após todas as validações.

  process.env.NODE_ENV = "test";

  process.env.DATABASE_URL = pooledUrl;

  process.env.DATABASE_URL_UNPOOLED =
    directUrl;

  process.env.JWT_SECRET = jwtSecret;

  process.env.ASSISTANT_ENABLED = "true";

  // Valor vazio explícito para impedir
  // preenchimento posterior pelo dotenv.

  process.env.GEMINI_API_KEY = "";

  return Object.freeze({
    databaseHost: expectedHost,

    databaseName: databaseName(direct),
  });
}
