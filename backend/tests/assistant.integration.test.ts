
import assert from "node:assert/strict";

import test from "node:test";

import { setTimeout as delay } from "node:timers/promises";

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
// FINANTECH AI - HTTP INTEGRATION TESTS
// ==========================================

interface ChatResult {
  readonly status: number;

  readonly body: {
    code?: string;
    message?: string;
    reply?: string;
  };
}

// ==========================================
// 1. REQUISIÇÃO HTTP AUTENTICADA
// ==========================================

async function sendChat(
  server: TestServer,
  user: TestUser,
  signal: AbortSignal
): Promise<ChatResult> {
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
        AbortSignal.timeout(40_000),
      ]),
    }
  );

  const body: unknown =
    await response.json();

  assert.ok(
    body !== null &&
    typeof body === "object" &&
    !Array.isArray(body),
    "A resposta deve ser um objeto JSON."
  );

  return {
    status: response.status,

    body: body as ChatResult["body"],
  };
}

// ==========================================
// 2. AGUARDAR ESTADO DO PROVEDOR
// ==========================================

async function waitForProvider(
  server: TestServer,

  predicate: (
    stats: ReturnType<
      TestServer["provider"]["getStats"]
    >
  ) => boolean,

  signal: AbortSignal,

  timeoutMs = 15_000
): Promise<void> {
  const deadline =
    performance.now() + timeoutMs;

  while (performance.now() < deadline) {
    signal.throwIfAborted();

    const stats =
      server.provider.getStats();

    if (predicate(stats)) {
      return;
    }

    await delay(
      25,
      undefined,
      { signal }
    );
  }

  throw new Error(
    "[Integration] Estado esperado do " +
    "provedor nao foi atingido."
  );
}

// ==========================================
// 3. VALIDAR RESPOSTA DE SUCESSO
// ==========================================

function assertSuccess(
  result: ChatResult
): void {
  assert.equal(
    result.status,
    200
  );

  assert.equal(
    typeof result.body.reply,
    "string"
  );

  assert.ok(
    result.body.reply?.trim()
  );
}

// ==========================================
// 4. TESTE INTEGRADO
// ==========================================

test(
  "Valida concorrencia individual e global via HTTP",

  {
    timeout: 180_000,
  },

  async (context) => {
    configureTestEnvironment();

    const { prisma } = await import(
      "../src/lib/prisma.js"
    );

    let fixtures:
      TestFixtures | undefined;

    let server:
      TestServer | undefined;

    const controller =
      new AbortController();

    const signal = AbortSignal.any([
      controller.signal,
      context.signal,
    ]);

    const pendingRequests:
      Promise<ChatResult>[] = [];

    // Registra as requisicoes pendentes
    // para permitir limpeza em caso de falha.

    function track(
      request: Promise<ChatResult>
    ): Promise<ChatResult> {
      pendingRequests.push(request);

      // Evita rejeicao nao tratada enquanto
      // outras verificacoes estao em andamento.

      void request.catch(() => {});

      return request;
    }

    try {
      // ====================================
      // 5. PREPARAR AMBIENTE
      // ====================================

      fixtures =
        await createTestFixtures();

      assert.equal(
        fixtures.users.length,
        4
      );

      const [
        userA,
        userB,
        userC,
        userD,
      ] = fixtures.users;

      assert.ok(userA);
      assert.ok(userB);
      assert.ok(userC);
      assert.ok(userD);

      server = await startTestServer({
        scenario: "success",

        delayMs: 15_000,

        reply:
          "Resposta integrada ficticia.",
      });

      assert.equal(
        process.env.GEMINI_API_KEY,
        ""
      );

      // ====================================
      // 6. CONCORRÊNCIA INDIVIDUAL
      // ====================================

      const firstRequest = track(
        sendChat(
          server,
          userA,
          signal
        )
      );

      await waitForProvider(
        server,

        (stats) =>
          stats.started === 1 &&
          stats.active === 1,

        signal
      );

      const duplicateRequest =
        await sendChat(
          server,
          userA,
          signal
        );

      assert.equal(
        duplicateRequest.status,
        429
      );

      assert.equal(
        duplicateRequest.body.code,
        "AI_REQUEST_IN_PROGRESS"
      );

      const individualStats =
        server.provider.getStats();

      assert.equal(
        individualStats.started,
        1
      );

      assert.equal(
        individualStats.active,
        1
      );

      console.log(
        "[Integration] Concorrencia " +
        "individual validada."
      );

      // ====================================
      // 7. FINALIZAR PRIMEIRA REQUISIÇÃO
      // ====================================

      assertSuccess(
        await firstRequest
      );

      await waitForProvider(
        server,

        (stats) =>
          stats.active === 0,

        signal
      );

      assert.equal(
        server.provider.getStats().completed,
        1
      );

      // ====================================
      // 8. RECUPERAÇÃO INDIVIDUAL
      // ====================================

      const recovery =
        await sendChat(
          server,
          userA,
          signal
        );

      assertSuccess(recovery);

      assert.equal(
        server.provider.getStats().completed,
        2
      );

      console.log(
        "[Integration] Recuperacao " +
        "individual validada."
      );

      // ====================================
      // 9. CONCORRÊNCIA GLOBAL
      // ====================================

      const globalA = track(
        sendChat(
          server,
          userA,
          signal
        )
      );

      const globalB = track(
        sendChat(
          server,
          userB,
          signal
        )
      );

      const globalC = track(
        sendChat(
          server,
          userC,
          signal
        )
      );

      await waitForProvider(
        server,

        (stats) =>
          stats.started === 5 &&
          stats.active === 3,

        signal
      );

      const globalBlocked =
        await sendChat(
          server,
          userD,
          signal
        );

      assert.equal(
        globalBlocked.status,
        429
      );

      assert.equal(
        globalBlocked.body.code,
        "AI_SERVER_BUSY"
      );

      const globalStats =
        server.provider.getStats();

      assert.equal(
        globalStats.started,
        5
      );

      assert.equal(
        globalStats.active,
        3
      );

      assert.equal(
        globalStats.peakActive,
        3
      );

      console.log(
        "[Integration] Concorrencia " +
        "global validada."
      );

      // ====================================
      // 10. FINALIZAR REQUISIÇÕES GLOBAIS
      // ====================================

      const globalResults =
        await Promise.all([
          globalA,
          globalB,
          globalC,
        ]);

      for (const result of globalResults) {
        assertSuccess(result);
      }

      await waitForProvider(
        server,

        (stats) =>
          stats.active === 0,

        signal
      );

      assert.equal(
        server.provider.getStats().completed,
        5
      );

      // ====================================
      // 11. RECUPERAÇÃO GLOBAL
      // ====================================

      const globalRecovery =
        await sendChat(
          server,
          userD,
          signal
        );

      assertSuccess(globalRecovery);

      console.log(
        "[Integration] Recuperacao " +
        "global validada."
      );

      // ====================================
      // 12. ESTATÍSTICAS FINAIS
      // ====================================

      const finalStats =
        server.provider.getStats();

      assert.equal(
        finalStats.started,
        6
      );

      assert.equal(
        finalStats.completed,
        6
      );

      assert.equal(
        finalStats.failed,
        0
      );

      assert.equal(
        finalStats.aborted,
        0
      );

      assert.equal(
        finalStats.active,
        0
      );

      assert.equal(
        finalStats.peakActive,
        3
      );

      console.log(
        "[Integration] Estatisticas " +
        "finais validadas."
      );

    } finally {
      // ====================================
      // 13. LIMPEZA CONTROLADA
      // ====================================

      controller.abort();

      try {
        if (server) {
          await server.close();
        }

      } finally {
        try {
          await Promise.allSettled(
            pendingRequests
          );

          if (server) {
            const cleanupSignal =
              AbortSignal.timeout(10_000);

            await waitForProvider(
              server,

              (stats) =>
                stats.active === 0,

              cleanupSignal,

              10_000
            );
          }

        } finally {
          try {
            if (fixtures) {
              await fixtures.cleanup();
            }

          } finally {
            await prisma.$disconnect();
          }
        }
      }
    }
  }
);

