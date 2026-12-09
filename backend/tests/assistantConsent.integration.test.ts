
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
  TERMS_VERSION,
} from "../src/config/terms";

import {
  AI_CONSENT_VERSION,
} from "../src/config/aiConsent";

// ==========================================
// FINANTECH AI
// TESTES DE INTEGRAÇÃO - CONSENTIMENTO IA
// ==========================================

const REQUEST_TIMEOUT_MS = 20_000;

const MOCK_REPLY =
  "Consentimento da IA validado com sucesso.";

const OLD_VERSION =
  `${AI_CONSENT_VERSION}-obsolete`;

const CONSENT_ENDPOINT = "/api/ai-consent";

const VALID_ACCEPTANCE = {
  accepted: true,
  version: AI_CONSENT_VERSION,
};

// ==========================================
// 1. BARREIRA DE SINCRONIZAÇÃO
// ==========================================

function createBarrier() {
  let release!: () => void;

  const promise = new Promise<void>(
    (resolve) => {
      release = resolve;
    }
  );

  return {
    promise,
    release,
  };
}

function createSynchronization() {
  return {
    entered: createBarrier(),
    gate: createBarrier(),
  };
}

// ==========================================
// 2. TESTE PRINCIPAL
// ==========================================

test(
  "Assistant - AI consent integration",
  { timeout: 300_000 },
  async (t) => {
    configureTestEnvironment();

    const { prisma } = await import(
      "../src/lib/prisma.js"
    );

    try {
      const fixtures =
        await createTestFixtures();

      const fixtureIds =
        fixtures.users.map(
          (user) => user.id
        );

      try {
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

        let synchronization:
          | ReturnType<
              typeof createSynchronization
            >
          | undefined;

        // ==================================
        // 3. SERVIDOR DE TESTES
        // ==================================

        const server = await startTestServer({
          scenario: "success",

          delayMs: 0,

          reply: MOCK_REPLY,

          beforeReply: async () => {
            const current = synchronization;

            if (!current) {
              return;
            }

            current.entered.release();

            await current.gate.promise;
          },
        });

        try {
          // ================================
          // 4. FUNÇÕES AUXILIARES
          // ================================

          async function request(
            endpoint: string,
            method: "GET" | "POST" | "DELETE",
            token?: string,
            body?: unknown
          ) {
            const headers = new Headers();

            if (token !== undefined) {
              headers.set(
                "Authorization",
                `Bearer ${token}`
              );
            }

            if (body !== undefined) {
              headers.set(
                "Content-Type",
                "application/json"
              );
            }

            const response = await fetch(
              `${server.baseUrl}${endpoint}`,
              {
                method,
                headers,

                body:
                  body === undefined
                    ? undefined
                    : JSON.stringify(body),

                redirect: "error",

                signal: AbortSignal.timeout(
                  REQUEST_TIMEOUT_MS
                ),
              }
            );

            assert.equal(
              response.headers.get(
                "cache-control"
              ),
              "no-store"
            );

            const data =
              await response.json();

            assert.ok(
              data !== null &&
              typeof data === "object" &&
              !Array.isArray(data)
            );

            return {
              status: response.status,
              data,
            };
          }

          async function readConsent(
            userId: string
          ) {
            return prisma.user.findUniqueOrThrow({
              where: {
                id: userId,
              },

              select: {
                aiConsent: true,
                aiConsentAt: true,
                aiConsentVersion: true,
              },
            });
          }

          async function requestAssistant(
            token: string
          ) {
            return request(
              "/api/assistant/chat",
              "POST",
              token,
              {
                message:
                  "Qual e o meu saldo financeiro?",

                history: [],
              }
            );
          }

          async function getConsent(
            token: string
          ) {
            return request(
              CONSENT_ENDPOINT,
              "GET",
              token
            );
          }

          async function grantConsent(
            token: string
          ) {
            return request(
              CONSENT_ENDPOINT,
              "POST",
              token,
              VALID_ACCEPTANCE
            );
          }

          async function revokeConsent(
            token: string
          ) {
            return request(
              CONSENT_ENDPOINT,
              "DELETE",
              token
            );
          }

          function assertConsentStatus(
            data: {
              accepted: boolean;
              acceptedAt: string | null;
              acceptedVersion: string | null;
              currentVersion: string;
            },
            accepted: boolean
          ) {
            assert.equal(
              data.accepted,
              accepted
            );

            assert.equal(
              data.currentVersion,
              AI_CONSENT_VERSION
            );

            if (accepted) {
              assert.equal(
                data.acceptedVersion,
                AI_CONSENT_VERSION
              );

              assert.equal(
                typeof data.acceptedAt,
                "string"
              );

              const timestamp = Date.parse(
                data.acceptedAt!
              );

              assert.ok(
                Number.isFinite(timestamp)
              );

              assert.ok(timestamp > 0);

              assert.ok(
                timestamp <= Date.now()
              );
            }
          }

          async function assertRevoked(
            userId: string
          ) {
            const persisted =
              await readConsent(userId);

            assert.equal(
              persisted.aiConsent,
              false
            );

            assert.equal(
              persisted.aiConsentAt,
              null
            );

            assert.equal(
              persisted.aiConsentVersion,
              null
            );
          }

          async function assertConsentBlocked(
            token: string
          ) {
            const before =
              server.provider.getStats().started;

            const result =
              await requestAssistant(token);

            assert.equal(result.status, 403);

            assert.equal(
              result.data.code,
              "AI_CONSENT_REQUIRED"
            );

            assert.equal(
              result.data.currentVersion,
              AI_CONSENT_VERSION
            );

            assert.equal(
              typeof result.data.message,
              "string"
            );

            assert.equal(
              "reply" in result.data,
              false
            );

            assert.equal(
              server.provider.getStats().started,
              before
            );
          }

          async function assertAssistantWorks(
            token: string
          ) {
            const before =
              server.provider.getStats();

            const result =
              await requestAssistant(token);

            assert.equal(result.status, 200);

            assert.equal(
              result.data.reply,
              MOCK_REPLY
            );

            const after =
              server.provider.getStats();

            assert.equal(
              after.started,
              before.started + 1
            );

            assert.equal(
              after.completed,
              before.completed + 1
            );

            assert.equal(after.active, 0);
          }

          // ================================
          // 5. ESTADO INICIAL CONTROLADO
          // ================================

          const validDate =
            new Date(Date.now() - 60_000);

          await prisma.user.updateMany({
            where: {
              id: {
                in: fixtureIds,
              },
            },

            data: {
              termsAccepted: true,

              termsAcceptedAt:
                validDate,

              termsAcceptedVersion:
                TERMS_VERSION,

              aiConsent: true,

              aiConsentAt:
                validDate,

              aiConsentVersion:
                AI_CONSENT_VERSION,
            },
          });

          const originalUserB =
            await readConsent(userB.id);

          // ================================
          // 6. AUTENTICAÇÃO OBRIGATÓRIA
          // ================================

          for (const method of [
            "GET",
            "POST",
            "DELETE",
          ] as const) {
            await t.test(
              `${method} consent without token returns 401`,
              async () => {
                const before =
                  await readConsent(userA.id);

                const result = await request(
                  CONSENT_ENDPOINT,
                  method,
                  undefined,
                  method === "POST"
                    ? VALID_ACCEPTANCE
                    : undefined
                );

                assert.equal(
                  result.status,
                  401
                );

                assert.equal(
                  typeof result.data.message,
                  "string"
                );

                assert.deepEqual(
                  await readConsent(userA.id),
                  before
                );
              }
            );
          }

          // ================================
          // 7. CONSENTIMENTO VIGENTE
          // ================================

          await t.test(
            "Current consent is accepted",
            async () => {
              const result =
                await getConsent(userA.token);

              assert.equal(result.status, 200);

              assertConsentStatus(
                result.data,
                true
              );

              assert.equal(
                result.data.acceptedAt,
                validDate.toISOString()
              );
            }
          );

          // ================================
          // 8. CONSENTIMENTOS IRREGULARES
          // ================================

          const invalidCases = [
            {
              name: "Consent never granted",

              data: {
                aiConsent: false,
                aiConsentAt: null,
                aiConsentVersion: null,
              },
            },

            {
              name: "Outdated consent version",

              data: {
                aiConsent: true,
                aiConsentAt: validDate,
                aiConsentVersion: OLD_VERSION,
              },
            },

            {
              name: "Missing consent version",

              data: {
                aiConsent: true,
                aiConsentAt: validDate,
                aiConsentVersion: null,
              },
            },

            {
              name: "Missing consent date",

              data: {
                aiConsent: true,
                aiConsentAt: null,
                aiConsentVersion:
                  AI_CONSENT_VERSION,
              },
            },

            {
              name: "Future consent date",

              data: {
                aiConsent: true,

                aiConsentAt: new Date(
                  Date.now() + 86_400_000
                ),

                aiConsentVersion:
                  AI_CONSENT_VERSION,
              },
            },

            {
              name: "Epoch consent date",

              data: {
                aiConsent: true,
                aiConsentAt: new Date(0),
                aiConsentVersion:
                  AI_CONSENT_VERSION,
              },
            },
          ];

          for (const scenario of invalidCases) {
            await t.test(
              `${scenario.name} blocks assistant`,
              async () => {
                await prisma.user.update({
                  where: {
                    id: userA.id,
                  },

                  data: scenario.data,
                });

                const result =
                  await getConsent(userA.token);

                assert.equal(
                  result.status,
                  200
                );

                assertConsentStatus(
                  result.data,
                  false
                );

                assert.equal(
                  result.data.acceptedVersion,
                  scenario.data.aiConsentVersion
                );

                assert.equal(
                  result.data.acceptedAt,
                  scenario.data.aiConsentAt
                    ?.toISOString() ?? null
                );

                await assertConsentBlocked(
                  userA.token
                );
              }
            );
          }

          // ================================
          // 9. CORPOS INVÁLIDOS
          // ================================

          const invalidBodies = [
            {
              name: "Outdated version",

              body: {
                accepted: true,
                version: OLD_VERSION,
              },
            },

            {
              name: "False acceptance",

              body: {
                accepted: false,
                version: AI_CONSENT_VERSION,
              },
            },

            {
              name: "Additional userId",

              body: {
                accepted: true,
                version: AI_CONSENT_VERSION,
                userId: userB.id,
              },
            },
          ];

          for (const scenario of invalidBodies) {
            await t.test(
              `POST rejects ${scenario.name}`,
              async () => {
                const beforeA =
                  await readConsent(userA.id);

                const beforeB =
                  await readConsent(userB.id);

                const result = await request(
                  CONSENT_ENDPOINT,
                  "POST",
                  userA.token,
                  scenario.body
                );

                assert.equal(
                  result.status,
                  400
                );

                assert.equal(
                  typeof result.data.message,
                  "string"
                );

                assert.equal(
                  result.data.currentVersion,
                  AI_CONSENT_VERSION
                );

                assert.deepEqual(
                  await readConsent(userA.id),
                  beforeA
                );

                assert.deepEqual(
                  await readConsent(userB.id),
                  beforeB
                );
              }
            );
          }

          // ================================
          // 10. REGULARIZAÇÃO
          // ================================

          await t.test(
            "POST regularizes invalid consent",
            async () => {
              const before = Date.now();

              const result =
                await grantConsent(userA.token);

              assert.equal(result.status, 200);

              assertConsentStatus(
                result.data.consent,
                true
              );

              const timestamp = Date.parse(
                result.data.consent.acceptedAt
              );

              assert.ok(timestamp >= before);

              const persisted =
                await readConsent(userA.id);

              assert.equal(
                persisted.aiConsent,
                true
              );

              assert.equal(
                persisted.aiConsentVersion,
                AI_CONSENT_VERSION
              );

              assert.equal(
                persisted.aiConsentAt
                  ?.toISOString(),

                result.data.consent.acceptedAt
              );
            }
          );

          // ================================
          // 11. IDEMPOTÊNCIA DA CONCESSÃO
          // ================================

          await t.test(
            "Repeated consent preserves date",
            async () => {
              const before =
                await readConsent(userA.id);

              assert.equal(
                before.aiConsent,
                true
              );

              assert.ok(before.aiConsentAt);

              const result =
                await grantConsent(userA.token);

              assert.equal(result.status, 200);

              assertConsentStatus(
                result.data.consent,
                true
              );

              assert.equal(
                result.data.consent.acceptedAt,
                before.aiConsentAt.toISOString()
              );

              assert.deepEqual(
                await readConsent(userA.id),
                before
              );
            }
          );

          // ================================
          // 12. REVOGAÇÃO
          // ================================

          await t.test(
            "DELETE revokes consent",
            async () => {
              const result =
                await revokeConsent(userA.token);

              assert.equal(result.status, 200);

              assertConsentStatus(
                result.data.consent,
                false
              );

              assert.equal(
                result.data.consent.acceptedAt,
                null
              );

              assert.equal(
                result.data.consent.acceptedVersion,
                null
              );

              await assertRevoked(userA.id);

              const status =
                await getConsent(userA.token);

              assert.equal(status.status, 200);

              assertConsentStatus(
                status.data,
                false
              );

              assert.equal(
                status.data.acceptedAt,
                null
              );

              assert.equal(
                status.data.acceptedVersion,
                null
              );
            }
          );

          // ================================
          // 13. IDEMPOTÊNCIA DA REVOGAÇÃO
          // ================================

          await t.test(
            "Repeated revocation remains revoked",
            async () => {
              const before =
                await readConsent(userA.id);

              const result =
                await revokeConsent(userA.token);

              assert.equal(result.status, 200);

              assertConsentStatus(
                result.data.consent,
                false
              );

              await assertRevoked(userA.id);

              assert.deepEqual(
                await readConsent(userA.id),
                before
              );
            }
          );

          // ================================
          // 14. BLOQUEIO APÓS REVOGAÇÃO
          // ================================

          await t.test(
            "Revoked consent blocks assistant",
            async () => {
              await assertRevoked(userA.id);

              await assertConsentBlocked(
                userA.token
              );

              assert.equal(
                server.provider.getStats().started,
                0
              );
            }
          );

          // ================================
          // 15. ISOLAMENTO ENTRE USUÁRIOS
          // ================================

          await t.test(
            "User A revocation does not affect user B",
            async () => {
              await assertRevoked(userA.id);

              assert.deepEqual(
                await readConsent(userB.id),
                originalUserB
              );

              const result =
                await getConsent(userB.token);

              assert.equal(result.status, 200);

              assertConsentStatus(
                result.data,
                true
              );

              await assertAssistantWorks(
                userB.token
              );

              await assertConsentBlocked(
                userA.token
              );
            }
          );

          // ================================
          // 16. NOVA CONCESSÃO
          // ================================

          await t.test(
            "Consent can be granted again",
            async () => {
              await assertRevoked(userA.id);

              const before = Date.now();

              const result =
                await grantConsent(userA.token);

              assert.equal(result.status, 200);

              assertConsentStatus(
                result.data.consent,
                true
              );

              assert.ok(
                Date.parse(
                  result.data.consent.acceptedAt
                ) >= before
              );

              const persisted =
                await readConsent(userA.id);

              assert.equal(
                persisted.aiConsent,
                true
              );

              assert.equal(
                persisted.aiConsentVersion,
                AI_CONSENT_VERSION
              );

              assert.equal(
                persisted.aiConsentAt
                  ?.toISOString(),

                result.data.consent.acceptedAt
              );
            }
          );

          // ================================
          // 17. RECUPERAÇÃO DE ACESSO
          // ================================

          await t.test(
            "Assistant works after consent is granted again",
            async () => {
              await assertAssistantWorks(
                userA.token
              );
            }
          );

          // ================================
          // 18. REVOGAÇÃO DURANTE PROCESSAMENTO
          // ================================

          await t.test(
            "Revocation during generation discards reply",
            async () => {
              const sync =
                createSynchronization();

              synchronization = sync;

              const before =
                server.provider.getStats();

              const pending =
                requestAssistant(userC.token);

              void pending.catch(() => {});

              try {
                await Promise.race([
                  sync.entered.promise,

                  pending.then(() => {
                    throw new Error(
                      "Request finished before synchronization."
                    );
                  }),
                ]);

                const waiting =
                  server.provider.getStats();

                assert.equal(
                  waiting.started,
                  before.started + 1
                );

                assert.equal(
                  waiting.completed,
                  before.completed
                );

                assert.equal(
                  waiting.active,
                  1
                );

                // Revogar enquanto o provedor
                // permanece bloqueado.

                const revoked =
                  await revokeConsent(userC.token);

                assert.equal(
                  revoked.status,
                  200
                );

                assertConsentStatus(
                  revoked.data.consent,
                  false
                );

                await assertRevoked(userC.id);

                assert.equal(
                  server.provider.getStats().active,
                  1
                );

                // Somente agora liberar
                // a resposta simulada.

                sync.gate.release();

                const result = await pending;

                assert.equal(
                  result.status,
                  403
                );

                assert.equal(
                  result.data.code,
                  "AI_CONSENT_REQUIRED"
                );

                assert.equal(
                  result.data.currentVersion,
                  AI_CONSENT_VERSION
                );

                assert.equal(
                  "reply" in result.data,
                  false
                );

                const after =
                  server.provider.getStats();

                assert.equal(
                  after.started,
                  before.started + 1
                );

                assert.equal(
                  after.completed,
                  before.completed + 1
                );

                assert.equal(after.active, 0);

                // Uma nova solicitação não deve
                // chegar ao provedor.

                await assertConsentBlocked(
                  userC.token
                );
              } finally {
                sync.gate.release();

                synchronization = undefined;

                await pending.catch(() => {});
              }
            }
          );

          // ================================
          // 19. EXCLUSÃO DURANTE PROCESSAMENTO
          // ================================

          await t.test(
            "Deleted user during generation receives 401",
            async () => {
              const sync =
                createSynchronization();

              synchronization = sync;

              const before =
                server.provider.getStats();

              const pending =
                requestAssistant(userD.token);

              void pending.catch(() => {});

              try {
                await Promise.race([
                  sync.entered.promise,

                  pending.then(() => {
                    throw new Error(
                      "Request finished before synchronization."
                    );
                  }),
                ]);

                assert.equal(
                  server.provider.getStats().active,
                  1
                );

                assert.equal(
                  server.provider.getStats().started,
                  before.started + 1
                );

                assert.equal(
                  server.provider.getStats().completed,
                  before.completed
                );

                // Excluir exclusivamente o
                // usuário fictício D.

                const deleted =
                  await prisma.user.deleteMany({
                    where: {
                      id: userD.id,
                    },
                  });

                assert.equal(deleted.count, 1);

                const remaining =
                  await prisma.user.count({
                    where: {
                      id: userD.id,
                    },
                  });

                assert.equal(remaining, 0);

                assert.equal(
                  server.provider.getStats().active,
                  1
                );

                sync.gate.release();

                const result = await pending;

                assert.equal(
                  result.status,
                  401
                );

                assert.equal(
                  typeof result.data.message,
                  "string"
                );

                assert.equal(
                  "reply" in result.data,
                  false
                );

                const after =
                  server.provider.getStats();

                assert.equal(
                  after.started,
                  before.started + 1
                );

                assert.equal(
                  after.completed,
                  before.completed + 1
                );

                assert.equal(after.active, 0);

                // Confirmar que o token antigo
                // não permite uma nova chamada.

                const rejected =
                  await requestAssistant(
                    userD.token
                  );

                assert.equal(
                  rejected.status,
                  401
                );

                assert.equal(
                  rejected.data.code,
                  "SESSION_INVALID"
                );

                assert.equal(
                  "reply" in rejected.data,
                  false
                );

                assert.equal(
                  server.provider.getStats().started,
                  after.started
                );

                // O usuário B permanece intacto.

                assert.deepEqual(
                  await readConsent(userB.id),
                  originalUserB
                );
              } finally {
                sync.gate.release();

                synchronization = undefined;

                await pending.catch(() => {});
              }
            }
          );

          // ================================
          // 20. ESTATÍSTICAS FINAIS
          // ================================

          const finalStats =
            server.provider.getStats();

          assert.equal(
            finalStats.started,
            4
          );

          assert.equal(
            finalStats.completed,
            4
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
            1
          );

        } finally {
          synchronization?.gate.release();

          await server.close();
        }

      } finally {
        // Remover exclusivamente os registros
        // fictícios desta execução.

        await fixtures.cleanup();

        const remainingUsers =
          await prisma.user.count({
            where: {
              id: {
                in: fixtureIds,
              },
            },
          });

        assert.equal(
          remainingUsers,
          0,
          "Test fixtures were not removed."
        );
      }

    } finally {
      await prisma.$disconnect();
    }
  }
);

