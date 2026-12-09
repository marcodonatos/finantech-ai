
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
// FINANTECH AI - HTTP FAILURE INTEGRATION
// ==========================================

interface ChatResult {
  readonly status: number;

  readonly body: {
    code?: string;
    message?: string;
    reply?: string;
  };
}

interface FailureScenario {
  readonly scenario:
    | "unavailable"
    | "rate-limit"
    | "unauthorized"
    | "forbidden"
    | "model-not-found"
    | "provider-timeout"
    | "empty"
    | "unexpected-error";

  readonly status: number;

  readonly code?: string;
}

// ==========================================
// 1. CENARIOS DE FALHA
// ==========================================

const FAILURE_SCENARIOS:
  readonly FailureScenario[] = [
    {
      scenario: "unavailable",
      status: 503,
      code: "AI_SERVICE_UNAVAILABLE",
    },

    {
      scenario: "rate-limit",
      status: 429,
      code: "AI_PROVIDER_RATE_LIMIT",
    },

    {
      scenario: "unauthorized",
      status: 503,
      code: "AI_PROVIDER_AUTH_ERROR",
    },

    {
      scenario: "forbidden",
      status: 503,
      code: "AI_PROVIDER_AUTH_ERROR",
    },

    {
      scenario: "model-not-found",
      status: 503,
      code: "AI_MODEL_UNAVAILABLE",
    },

    {
      scenario: "provider-timeout",
      status: 504,
      code: "AI_REQUEST_TIMEOUT",
    },

    {
      scenario: "empty",
      status: 502,
    },

    {
      scenario: "unexpected-error",
      status: 500,
      code: "AI_INTERNAL_ERROR",
    },
  ];

// ==========================================
// 2. REQUISICAO HTTP AUTENTICADA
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
        AbortSignal.timeout(45_000),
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
// 3. AGUARDAR ESTADO DO PROVEDOR
// ==========================================

async function waitForProvider(
  server: TestServer,

  predicate: (
    stats: ReturnType<
      TestServer["provider"]["getStats"]
    >
  ) => boolean,

  signal: AbortSignal,

  timeoutMs = 20_000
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
    "[Failures Integration] Estado esperado " +
    "do provedor nao foi atingido."
  );
}

// ==========================================
// 4. VALIDAR RESPOSTA SEGURA
// ==========================================

function assertSafeError(
  result: ChatResult,

  expectedStatus: number,

  expectedCode?: string
): void {
  assert.equal(
    result.status,
    expectedStatus
  );

  if (expectedCode) {
    assert.equal(
      result.body.code,
      expectedCode
    );
  }

  assert.equal(
    result.body.reply,
    undefined
  );

  assert.equal(
    typeof result.body.message,
    "string"
  );

  assert.ok(
    result.body.message?.trim()
  );

  const serialized =
    JSON.stringify(result.body);

  const forbiddenPatterns = [
    /postgres(?:ql)?:\/\//i,

    /DATABASE_URL/i,

    /JWT_SECRET/i,

    /GEMINI_API_KEY/i,

    /MockProviderError/i,

    /node_modules/i,

    /assistantRoutes\.ts/i,

    /"stack"\s*:/i,
  ];

  for (const pattern of forbiddenPatterns) {
    assert.doesNotMatch(
      serialized,
      pattern,

      "A resposta expoe detalhes internos."
    );
  }
}

// ==========================================
// 5. TESTE INTEGRADO
// ==========================================

test(
  "Valida falhas, cancelamento e recuperacao via HTTP",

  {
    timeout: 240_000,
  },

  async (context) => {
    configureTestEnvironment();

    const { prisma } = await import(
      "../src/lib/prisma.js"
    );

    let fixtures:
      TestFixtures | undefined;

    const servers: TestServer[] = [];

    const pendingRequests:
      Promise<ChatResult>[] = [];

    const controller =
      new AbortController();

    const signal = AbortSignal.any([
      controller.signal,
      context.signal,
    ]);

    // ======================================
    // 6. REGISTRAR SERVIDORES
    // ======================================

    async function openServer(
      options: Parameters<
        typeof startTestServer
      >[0]
    ): Promise<TestServer> {
      const server =
        await startTestServer(options);

      servers.push(server);

      return server;
    }

    try {
      // ====================================
      // 7. PREPARAR FIXTURES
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

      const users = [
        userA,
        userB,
        userC,
        userD,
      ];

      assert.equal(
        process.env.NODE_ENV,
        "test"
      );

      assert.equal(
        process.env.GEMINI_API_KEY,
        ""
      );

      // ====================================
      // 8. EXECUTAR CENARIOS DE FALHA
      // ====================================

      for (
        let index = 0;
        index < FAILURE_SCENARIOS.length;
        index++
      ) {
        const scenario =
          FAILURE_SCENARIOS[index];

        const user =
          users[index % users.length];

        assert.ok(scenario);
        assert.ok(user);

        const server =
          await openServer({
            scenario: scenario.scenario,

            delayMs: 50,
          });

        try {
          const result =
            await sendChat(
              server,
              user,
              signal
            );

          assertSafeError(
            result,
            scenario.status,
            scenario.code
          );

          await waitForProvider(
            server,

            (stats) =>
              stats.active === 0,

            signal
          );

          const stats =
            server.provider.getStats();

          assert.equal(
            stats.started,
            1
          );

          assert.equal(
            stats.active,
            0
          );

          assert.equal(
            stats.aborted,
            0
          );

          assert.equal(
            stats.peakActive,
            1
          );

          // Resposta vazia e uma chamada
          // concluida pelo provedor, mas
          // rejeitada pela rota HTTP.

          if (
            scenario.scenario === "empty"
          ) {
            assert.equal(
              stats.completed,
              1
            );

            assert.equal(
              stats.failed,
              0
            );

          } else {
            assert.equal(
              stats.completed,
              0
            );

            assert.equal(
              stats.failed,
              1
            );
          }

          console.log(
            "[Failures Integration] " +
            scenario.scenario +
            " -> HTTP " +
            result.status +
            " validado."
          );

        } finally {
          await server.close();
        }
      }

      // ====================================
      // 9. CANCELAMENTO PELO CLIENTE
      // ====================================

      const cancellationServer =
        await openServer({
          scenario: "slow",

          delayMs: 25_000,

          reply:
            "Resposta que nao deve ser entregue.",
        });

      const requestController =
        new AbortController();

      const cancellationSignal =
        AbortSignal.any([
          signal,

          requestController.signal,
        ]);

      const cancelledRequest =
        sendChat(
          cancellationServer,
          userA,
          cancellationSignal
        );

      pendingRequests.push(
        cancelledRequest
      );

      void cancelledRequest.catch(
        () => {}
      );

      // Aguarda a entrada real no provedor
      // antes de cancelar a requisicao.

      await waitForProvider(
        cancellationServer,

        (stats) =>
          stats.started === 1 &&
          stats.active === 1,

        signal
      );

      requestController.abort();

      await assert.rejects(
        cancelledRequest,

        {
          name: "AbortError",
        }
      );

      // O servidor deve detectar o fechamento
      // da conexao e cancelar o provedor.

      await waitForProvider(
        cancellationServer,

        (stats) =>
          stats.aborted === 1 &&
          stats.active === 0,

        signal,

        10_000
      );

      const cancellationStats =
        cancellationServer.provider
          .getStats();

      assert.equal(
        cancellationStats.started,
        1
      );

      assert.equal(
        cancellationStats.completed,
        0
      );

      assert.equal(
        cancellationStats.failed,
        0
      );

      assert.equal(
        cancellationStats.aborted,
        1
      );

      assert.equal(
        cancellationStats.active,
        0
      );

      assert.equal(
        cancellationStats.peakActive,
        1
      );

      console.log(
        "[Failures Integration] " +
        "Cancelamento pelo cliente validado."
      );

      await cancellationServer.close();

      // ====================================
      // 10. RECUPERACAO DO ASSISTENTE
      // ====================================

      const recoveryServer =
        await openServer({
          scenario: "success",

          delayMs: 100,

          reply:
            "Assistente recuperado apos falhas.",
        });

      // Reutiliza o mesmo usuario que
      // cancelou a requisicao anterior.

      const recovery =
        await sendChat(
          recoveryServer,
          userA,
          signal
        );

      assert.equal(
        recovery.status,
        200
      );

      assert.equal(
        recovery.body.reply,
        "Assistente recuperado apos falhas."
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

      console.log(
        "[Failures Integration] " +
        "Recuperacao HTTP 200 validada."
      );

      // ====================================
      // 11. ESTATISTICAS CONSOLIDADAS
      // ====================================

      const totals = servers.reduce(
        (total, server) => {
          const stats =
            server.provider.getStats();

          return {
            started:
              total.started + stats.started,

            completed:
              total.completed + stats.completed,

            failed:
              total.failed + stats.failed,

            aborted:
              total.aborted + stats.aborted,

            active:
              total.active + stats.active,
          };
        },

        {
          started: 0,
          completed: 0,
          failed: 0,
          aborted: 0,
          active: 0,
        }
      );

      assert.deepEqual(
        totals,

        {
          started: 10,
          completed: 2,
          failed: 7,
          aborted: 1,
          active: 0,
        }
      );

      assert.equal(
        process.env.GEMINI_API_KEY,
        ""
      );

      console.log(
        "[Failures Integration] " +
        "Estatisticas consolidadas validadas."
      );

    } finally {
      // ====================================
      // 12. CANCELAR REQUISICOES PENDENTES
      // ====================================

      controller.abort();

      try {
        // ==================================
        // 13. ENCERRAR SERVIDORES
        // ==================================

        const closeResults =
          await Promise.allSettled(
            servers.map(
              (server) => server.close()
            )
          );

        await Promise.allSettled(
          pendingRequests
        );

        const cleanupSignal =
          AbortSignal.timeout(10_000);

        const idleResults =
          await Promise.allSettled(
            servers.map(
              (server) =>
                waitForProvider(
                  server,

                  (stats) =>
                    stats.active === 0,

                  cleanupSignal,

                  10_000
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
          // 14. REMOVER FIXTURES
          // ================================

          if (fixtures) {
            await fixtures.cleanup();
          }

        } finally {
          // ================================
          // 15. DESCONECTAR PRISMA
          // ================================

          await prisma.$disconnect();
        }
      }
    }
  }
);
