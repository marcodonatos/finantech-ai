
import assert from "node:assert/strict";

import test from "node:test";

import {
  setTimeout as delay,
} from "node:timers/promises";

import {
  configureTestEnvironment,
} from "./testEnvironment";

import {
  createTestFixtures,
  type TestFixtures,
  type TestUser,
} from "./testFixtures";

import {
  startTestServer,
  type TestServer,
} from "./testServer";

// ==========================================
// FINANTECH AI - HTTP TIMEOUT INTEGRATION
// ==========================================

interface ChatResult {
  readonly status: number;

  readonly elapsedMs: number;

  readonly body: {
    code?: string;
    message?: string;
    reply?: string;
  };
}

// ==========================================
// 1. CONFIGURACOES DO TESTE
// ==========================================

const BACKEND_TIMEOUT_MS = 30_000;

const MOCK_DELAY_MS = 35_000;

const CLIENT_TIMEOUT_MS = 45_000;

const PROVIDER_CLEANUP_TIMEOUT_MS = 10_000;

// ==========================================
// 2. REQUISICAO HTTP AUTENTICADA
// ==========================================

async function sendChat(
  server: TestServer,
  user: TestUser,
  signal: AbortSignal
): Promise<ChatResult> {
  const startedAt = performance.now();

  const response = await fetch(
    `${server.baseUrl}/api/assistant/chat`,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",

        Authorization:
          `Bearer ${user.token}`,
      },

      body: JSON.stringify({
        message:
          "Qual e o resumo das minhas financas?",

        history: [],
      }),

      signal: AbortSignal.any([
        signal,

        AbortSignal.timeout(
          CLIENT_TIMEOUT_MS
        ),
      ]),
    }
  );

  const body: unknown =
    await response.json();

  const elapsedMs =
    performance.now() - startedAt;

  assert.ok(
    body !== null &&
    typeof body === "object" &&
    !Array.isArray(body),
    "A resposta deve ser um objeto JSON."
  );

  return {
    status: response.status,

    elapsedMs,

    body: body as ChatResult["body"],
  };
}

// ==========================================
// 3. AGUARDAR ENCERRAMENTO DO PROVEDOR
// ==========================================

async function waitForProviderIdle(
  server: TestServer,

  signal: AbortSignal
): Promise<void> {
  const deadline =
    performance.now() +
    PROVIDER_CLEANUP_TIMEOUT_MS;

  while (performance.now() < deadline) {
    signal.throwIfAborted();

    const stats =
      server.provider.getStats();

    if (stats.active === 0) {
      return;
    }

    await delay(
      25,
      undefined,
      { signal }
    );
  }

  throw new Error(
    "[Timeout Integration] O provedor " +
    "nao encerrou dentro do limite esperado."
  );
}

// ==========================================
// 4. TESTE INTEGRADO
// ==========================================

test(
  "Valida timeout HTTP, cancelamento e recuperacao",

  {
    timeout: 180_000,
  },

  async (context) => {
    // ======================================
    // 5. VALIDAR AMBIENTE
    // ======================================

    configureTestEnvironment();

    const { prisma } = await import(
      "../src/lib/prisma.js"
    );

    let fixtures:
      TestFixtures | undefined;

    let timeoutServer:
      TestServer | undefined;

    let recoveryServer:
      TestServer | undefined;

    const controller =
      new AbortController();

    const signal = AbortSignal.any([
      controller.signal,
      context.signal,
    ]);

    try {
      // ====================================
      // 6. PREPARAR USUARIOS FICTICIOS
      // ====================================

      fixtures =
        await createTestFixtures();

      assert.equal(
        fixtures.users.length,
        4
      );

      const userA = fixtures.users[0];

      assert.ok(
        userA,
        "Usuario ficticio nao encontrado."
      );

      assert.equal(
        process.env.NODE_ENV,
        "test"
      );

      assert.equal(
        process.env.GEMINI_API_KEY,
        ""
      );

      // ====================================
      // 7. INICIAR PROVEDOR LENTO
      // ====================================

      timeoutServer =
        await startTestServer({
          scenario: "timeout",

          delayMs: MOCK_DELAY_MS,

          reply:
            "Esta resposta nao deve ser entregue.",
        });

      const initialStats =
        timeoutServer.provider.getStats();

      assert.equal(
        initialStats.started,
        0
      );

      assert.equal(
        initialStats.active,
        0
      );

      console.log(
        "[Timeout Integration] " +
        "Provedor lento iniciado."
      );

      // ====================================
      // 8. EXECUTAR REQUISICAO COM TIMEOUT
      // ====================================

      const timeoutResult =
        await sendChat(
          timeoutServer,
          userA,
          signal
        );

      // ====================================
      // 9. VALIDAR RESPOSTA HTTP 504
      // ====================================

      assert.equal(
        timeoutResult.status,
        504
      );

      assert.equal(
        timeoutResult.body.code,
        "AI_REQUEST_TIMEOUT"
      );

      assert.equal(
        timeoutResult.body.reply,
        undefined
      );

      assert.equal(
        typeof timeoutResult.body.message,
        "string"
      );

      assert.ok(
        timeoutResult.body.message?.trim()
      );

      console.log(
        "[Timeout Integration] " +
        "HTTP 504 validado."
      );

      // ====================================
      // 10. VALIDAR TEMPO DE RESPOSTA
      // ====================================

      assert.ok(
        timeoutResult.elapsedMs >=
          BACKEND_TIMEOUT_MS - 1000,

        "Timeout ocorreu antes do esperado."
      );

      assert.ok(
        timeoutResult.elapsedMs <
          CLIENT_TIMEOUT_MS,

        "Resposta excedeu o limite do cliente."
      );

      console.log(
        "[Timeout Integration] " +
        "Tempo de resposta: " +
        Math.round(
          timeoutResult.elapsedMs
        ) +
        " ms."
      );

      // ====================================
      // 11. AGUARDAR CANCELAMENTO
      // ====================================

      await waitForProviderIdle(
        timeoutServer,
        signal
      );

      const timeoutStats =
        timeoutServer.provider.getStats();

      assert.equal(
        timeoutStats.started,
        1
      );

      assert.equal(
        timeoutStats.completed,
        0
      );

      assert.equal(
        timeoutStats.failed,
        0
      );

      assert.equal(
        timeoutStats.aborted,
        1
      );

      assert.equal(
        timeoutStats.active,
        0
      );

      assert.equal(
        timeoutStats.peakActive,
        1
      );

      console.log(
        "[Timeout Integration] " +
        "Cancelamento do provedor validado."
      );

      // ====================================
      // 12. ENCERRAR SERVIDOR LENTO
      // ====================================

      await timeoutServer.close();

      // ====================================
      // 13. INICIAR SERVIDOR DE RECUPERACAO
      // ====================================

      recoveryServer =
        await startTestServer({
          scenario: "success",

          delayMs: 100,

          reply:
            "Assistente recuperado com sucesso.",
        });

      // ====================================
      // 14. REUTILIZAR O MESMO USUARIO
      // ====================================

      const recoveryResult =
        await sendChat(
          recoveryServer,
          userA,
          signal
        );

      assert.equal(
        recoveryResult.status,
        200
      );

      assert.equal(
        recoveryResult.body.reply,
        "Assistente recuperado com sucesso."
      );

      assert.equal(
        recoveryResult.body.code,
        undefined
      );

      console.log(
        "[Timeout Integration] " +
        "Recuperacao do usuario validada."
      );

      // ====================================
      // 15. VALIDAR ESTATISTICAS DA RECUPERACAO
      // ====================================

      await waitForProviderIdle(
        recoveryServer,
        signal
      );

      const recoveryStats =
        recoveryServer.provider.getStats();

      assert.equal(
        recoveryStats.started,
        1
      );

      assert.equal(
        recoveryStats.completed,
        1
      );

      assert.equal(
        recoveryStats.failed,
        0
      );

      assert.equal(
        recoveryStats.aborted,
        0
      );

      assert.equal(
        recoveryStats.active,
        0
      );

      assert.equal(
        recoveryStats.peakActive,
        1
      );

      // ====================================
      // 16. CONFIRMAR ESTADO FINAL
      // ====================================

      assert.equal(
        timeoutServer.provider
          .getStats().active,
        0
      );

      assert.equal(
        recoveryServer.provider
          .getStats().active,
        0
      );

      assert.equal(
        process.env.GEMINI_API_KEY,
        ""
      );

      console.log(
        "[Timeout Integration] " +
        "Estatisticas finais validadas."
      );

    } finally {
      // ====================================
      // 17. CANCELAR REQUISICOES PENDENTES
      // ====================================

      controller.abort();

      try {
        // ==================================
        // 18. ENCERRAR SERVIDORES
        // ==================================

        const servers = [
          timeoutServer,
          recoveryServer,
        ].filter(
          (server): server is TestServer =>
            server !== undefined
        );

        const closeResults =
          await Promise.allSettled(
            servers.map(
              (server) => server.close()
            )
          );

        const cleanupSignal =
          AbortSignal.timeout(
            PROVIDER_CLEANUP_TIMEOUT_MS
          );

        const idleResults =
          await Promise.allSettled(
            servers.map(
              (server) =>
                waitForProviderIdle(
                  server,
                  cleanupSignal
                )
            )
          );

        const cleanupErrors = [
          ...closeResults,
          ...idleResults,
        ].filter(
          (result) =>
            result.status === "rejected"
        );

        assert.equal(
          cleanupErrors.length,
          0,
          "Falha no encerramento dos servidores."
        );

      } finally {
        try {
          // ================================
          // 19. REMOVER DADOS FICTICIOS
          // ================================

          if (fixtures) {
            await fixtures.cleanup();
          }

        } finally {
          // ================================
          // 20. DESCONECTAR PRISMA
          // ================================

          await prisma.$disconnect();
        }
      }
    }
  }
);
