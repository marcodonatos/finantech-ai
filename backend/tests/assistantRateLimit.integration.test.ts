
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  configureTestEnvironment,
} from "./testEnvironment";

import {
  createTestFixtures,
} from "./testFixtures";

import {
  startTestServer,
} from "./testServer";

import {
  ASSISTANT_CONFIG,
} from "../src/config/assistantConfig";

// ==========================================
// FINANTECH AI - RATE LIMIT INTEGRATION
// ==========================================

test(
  "Integração dos limites com o Assistente IA",
  { timeout: 240_000 },
  async (t) => {
    configureTestEnvironment();

    assert.equal(process.env.NODE_ENV, "test");
    assert.equal(process.env.GEMINI_API_KEY, "");

    const { prisma } = await import(
      "../src/lib/prisma.js"
    );

    const reply =
      "Resposta simulada para teste de limites.";

    let fixtures:
      | Awaited<ReturnType<typeof createTestFixtures>>
      | undefined;

    let server:
      | Awaited<ReturnType<typeof startTestServer>>
      | undefined;

    try {
      fixtures = await createTestFixtures();

      const [userA, userB, userC, userD] =
        fixtures.users;

      assert.ok(userA);
      assert.ok(userB);
      assert.ok(userC);
      assert.ok(userD);

      const fixtureIds = fixtures.users.map(
        (user) => user.id
      );

      const runningServer = await startTestServer({
        scenario: "success",
        delayMs: 0,
        reply,
      });

      server = runningServer;

      // ======================================
      // FUNÇÕES AUXILIARES
      // ======================================

      async function requestAssistant(
        token?: string
      ) {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };

        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(
          `${runningServer.baseUrl}/api/assistant/chat`,
          {
            method: "POST",
            headers,

            body: JSON.stringify({
              message: "Qual e o meu saldo financeiro?",
              history: [],
            }),

            redirect: "error",

            signal: AbortSignal.timeout(20_000),
          }
        );

        return {
          status: response.status,
          headers: response.headers,
          body: await response.json(),
        };
      }

      async function assertAllowed(
        token: string
      ) {
        const before =
          runningServer.provider.getStats().started;

        const result =
          await requestAssistant(token);

        assert.equal(
          result.status,
          200,
          JSON.stringify(result.body)
        );

        assert.equal(result.body.reply, reply);

        assert.equal(
          runningServer.provider.getStats().started,
          before + 1
        );
      }

      async function assertRejected(
        token: string | undefined,
        expectedStatus: number,
        expectedCode?: string
      ) {
        const before =
          runningServer.provider.getStats().started;

        const result =
          await requestAssistant(token);

        assert.equal(
          result.status,
          expectedStatus,
          JSON.stringify(result.body)
        );

        assert.equal(
          typeof result.body.message,
          "string"
        );

        assert.equal(
          Object.hasOwn(result.body, "reply"),
          false
        );

        if (expectedCode !== undefined) {
          assert.equal(
            result.body.code,
            expectedCode
          );
        }

        assert.equal(
          runningServer.provider.getStats().started,
          before,
          "Requisição bloqueada chegou ao provedor."
        );

        if (expectedStatus === 429) {
          const retryAfter =
            result.headers.get("retry-after");

          assert.ok(retryAfter);

          assert.ok(
            Number.isFinite(Number(retryAfter))
          );

          assert.ok(Number(retryAfter) > 0);

          assert.ok(
            result.headers.get("ratelimit")
          );

          assert.ok(
            result.headers.get("ratelimit-policy")
          );
        }

        return result;
      }

      // ======================================
      // 1. AUTENTICAÇÃO OBRIGATÓRIA
      // ======================================

      await t.test(
        "Requisições sem autenticação não chegam ao provedor",
        async () => {
          for (
            let i = 0;
            i <= ASSISTANT_CONFIG.globalRequestsPerMinute;
            i++
          ) {
            await assertRejected(undefined, 401);
          }

          assert.equal(
            runningServer.provider.getStats().started,
            0
          );
        }
      );

      // ======================================
      // 2. TERMOS DE USO
      // ======================================

      await t.test(
        "Termos inválidos não consomem a cota do assistente",
        async () => {
          const original = await prisma.user.findUniqueOrThrow({
            where: {
              id: userA.id,
            },

            select: {
              termsAccepted: true,
              termsAcceptedAt: true,
              termsAcceptedVersion: true,
            },
          });

          try {
            await prisma.user.update({
              where: {
                id: userA.id,
              },

              data: {
                termsAccepted: false,
                termsAcceptedAt: null,
                termsAcceptedVersion: null,
              },
            });

            for (
              let i = 0;
              i <= ASSISTANT_CONFIG.requestsPerMinute;
              i++
            ) {
              await assertRejected(
                userA.token,
                403,
                "TERMS_ACCEPTANCE_REQUIRED"
              );
            }
          } finally {
            await prisma.user.update({
              where: {
                id: userA.id,
              },

              data: original,
            });
          }
        }
      );

      // ======================================
      // 3. CONSENTIMENTO DA IA
      // ======================================

      await t.test(
        "Consentimento inválido não consome a cota do assistente",
        async () => {
          const original = await prisma.user.findUniqueOrThrow({
            where: {
              id: userA.id,
            },

            select: {
              aiConsent: true,
              aiConsentAt: true,
              aiConsentVersion: true,
            },
          });

          try {
            await prisma.user.update({
              where: {
                id: userA.id,
              },

              data: {
                aiConsent: false,
                aiConsentAt: null,
                aiConsentVersion: null,
              },
            });

            for (
              let i = 0;
              i <= ASSISTANT_CONFIG.requestsPerMinute;
              i++
            ) {
              await assertRejected(
                userA.token,
                403,
                "AI_CONSENT_REQUIRED"
              );
            }
          } finally {
            await prisma.user.update({
              where: {
                id: userA.id,
              },

              data: original,
            });
          }
        }
      );

      // ======================================
      // 4. LIMITE INDIVIDUAL
      // ======================================

      const windowStartedAt = performance.now();

      function assertSameWindow() {
        assert.ok(
          performance.now() - windowStartedAt < 60_000,
          "A execução ultrapassou a janela de um minuto."
        );
      }

      await t.test(
        "Usuário A utiliza toda a cota individual",
        async () => {
          for (
            let i = 0;
            i < ASSISTANT_CONFIG.requestsPerMinute;
            i++
          ) {
            await assertAllowed(userA.token);
          }

          assertSameWindow();

          assert.equal(
            runningServer.provider.getStats().started,
            5
          );
        }
      );

      // ======================================
      // 5. BLOQUEIO INDIVIDUAL
      // ======================================

      await t.test(
        "Sexta solicitação do usuário A retorna HTTP 429",
        async () => {
          assertSameWindow();

          const result = await assertRejected(
            userA.token,
            429
          );

          assertSameWindow();

          assert.ok(
            result.headers
              .get("ratelimit-policy")
              ?.includes("assistant-user-minute")
          );

          assert.equal(
            runningServer.provider.getStats().started,
            5
          );
        }
      );

      // ======================================
      // 6. ISOLAMENTO ENTRE USUÁRIOS
      // ======================================

      await t.test(
        "Usuário B mantém sua cota individual",
        async () => {
          for (
            let i = 0;
            i < ASSISTANT_CONFIG.requestsPerMinute;
            i++
          ) {
            assertSameWindow();

            await assertAllowed(userB.token);
          }

          assertSameWindow();

          assert.equal(
            runningServer.provider.getStats().started,
            10
          );
        }
      );

      // ======================================
      // 7. BLOQUEIO GLOBAL
      // ======================================

      await t.test(
        "Limite global bloqueia usuários C e D",
        async () => {
          for (const user of [userC, userD]) {
            assertSameWindow();

            const result = await assertRejected(
              user.token,
              429
            );

            assertSameWindow();

            assert.ok(
              result.headers
                .get("ratelimit-policy")
                ?.includes("assistant-global-minute")
            );
          }

          assert.equal(
            runningServer.provider.getStats().started,
            10
          );
        }
      );

      // ======================================
      // 8. ESTATÍSTICAS FINAIS
      // ======================================

      await t.test(
        "Somente solicitações autorizadas chegam ao provedor",
        () => {
          assert.deepEqual(
            runningServer.provider.getStats(),
            {
              started: 10,
              completed: 10,
              failed: 0,
              aborted: 0,
              active: 0,
              peakActive: 1,
            }
          );
        }
      );

      // ======================================
      // LIMPEZA E VERIFICAÇÃO
      // ======================================

      await runningServer.close();

      await fixtures.cleanup();

      const remainingUsers = await prisma.user.count({
        where: {
          id: {
            in: fixtureIds,
          },
        },
      });

      assert.equal(remainingUsers, 0);

    } finally {
      try {
        if (server) {
          await server.close();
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
);
