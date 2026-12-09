
import assert from "node:assert/strict";

import { test } from "node:test";

import jwt from "jsonwebtoken";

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
// TESTES DE INTEGRAÇÃO - TERMOS DE USO
// ==========================================

const REQUEST_TIMEOUT_MS = 15_000;

const MOCK_REPLY =
  "Termos de Uso validados com sucesso.";

const OLD_TERMS_VERSION =
  `${TERMS_VERSION}-obsolete`;

// ==========================================
// 1. TESTE PRINCIPAL
// ==========================================

test(
  "Assistant - Terms of Use integration",
  { timeout: 240_000 },
  async (t) => {

    configureTestEnvironment();

    const { prisma } = await import(
      "../src/lib/prisma.js"
    );

    try {
      const secret = process.env.JWT_SECRET;

      assert.ok(secret);

      assert.ok(
        Buffer.byteLength(secret, "utf8") >= 32
      );

      assert.equal(secret, secret.trim());

      // ====================================
      // 2. CRIAR USUÁRIOS FICTÍCIOS
      // ====================================

      const fixtures =
        await createTestFixtures();

      const fixtureIds = fixtures.users.map(
        (user) => user.id
      );

      try {
        const [userA, userB, userC] =
          fixtures.users;

        assert.ok(userA);
        assert.ok(userB);
        assert.ok(userC);

        // ==================================
        // 3. INICIAR SERVIDOR
        // ==================================

        const server = await startTestServer({
          scenario: "success",
          delayMs: 50,
          reply: MOCK_REPLY,
        });

        try {

          // ================================
          // 4. FUNÇÕES AUXILIARES
          // ================================

          async function request(
            endpoint: string,
            method: "GET" | "POST",
            token?: string,
            body?: unknown
          ) {
            const headers =
              new Headers();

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

          async function readTerms(
            userId: string
          ) {
            return prisma.user.findUniqueOrThrow({
              where: {
                id: userId,
              },

              select: {
                termsAccepted: true,
                termsAcceptedAt: true,
                termsAcceptedVersion: true,
              },
            });
          }

          async function assertTermsBlocked(
            token: string
          ) {
            const before =
              server.provider.getStats().started;

            const result =
              await requestAssistant(token);

            assert.equal(result.status, 403);

            assert.equal(
              result.data.code,
              "TERMS_ACCEPTANCE_REQUIRED"
            );

            assert.equal(
              result.data.currentVersion,
              TERMS_VERSION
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

          // ================================
          // 5. ESTADO INICIAL CONTROLADO
          // ================================

          const validTermsDate =
            new Date(Date.now() - 60_000);

          await prisma.user.updateMany({
            where: {
              id: {
                in: [
                  userA.id,
                  userB.id,
                  userC.id,
                ],
              },
            },

            data: {
              termsAccepted: true,

              termsAcceptedAt:
                validTermsDate,

              termsAcceptedVersion:
                TERMS_VERSION,

              aiConsent: true,

              aiConsentAt:
                validTermsDate,

              aiConsentVersion:
                AI_CONSENT_VERSION,
            },
          });

          const originalUserB =
            await readTerms(userB.id);

          // ================================
          // 6. TESTES DE AUTENTICAÇÃO
          // ================================

          await t.test(
            "GET terms without token returns 401",
            async () => {
              const result = await request(
                "/api/terms",
                "GET"
              );

              assert.equal(result.status, 401);

              assert.equal(
                typeof result.data.message,
                "string"
              );
            }
          );

          await t.test(
            "POST terms without token returns 401",
            async () => {
              const before =
                await readTerms(userA.id);

              const result = await request(
                "/api/terms",
                "POST",
                undefined,
                {
                  accepted: true,
                  version: TERMS_VERSION,
                }
              );

              assert.equal(result.status, 401);

              assert.deepEqual(
                await readTerms(userA.id),
                before
              );
            }
          );

          await t.test(
            "Expired token returns 401",
            async () => {
              const now = Math.floor(
                Date.now() / 1000
              );

              const expiredToken = jwt.sign(
                {
                  sub: userA.id,
                  iat: now - 3600,
                  exp: now - 1,
                },
                secret,
                {
                  algorithm: "HS256",
                }
              );

              const result = await request(
                "/api/terms",
                "GET",
                expiredToken
              );

              assert.equal(result.status, 401);
            }
          );

          // ================================
          // 7. CONSULTAR ACEITE VÁLIDO
          // ================================

          await t.test(
            "Current terms are accepted",
            async () => {
              const result = await request(
                "/api/terms",
                "GET",
                userA.token
              );

              assert.equal(result.status, 200);

              assert.equal(
                result.data.accepted,
                true
              );

              assert.equal(
                result.data.acceptedVersion,
                TERMS_VERSION
              );

              assert.equal(
                result.data.currentVersion,
                TERMS_VERSION
              );

              assert.equal(
                result.data.acceptedAt,
                validTermsDate.toISOString()
              );
            }
          );

          // ================================
          // 8. TERMOS NÃO ACEITOS
          // ================================

          await t.test(
            "Terms not accepted block assistant",
            async () => {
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

              await assertTermsBlocked(
                userA.token
              );
            }
          );

          // ================================
          // 9. VERSÃO DESATUALIZADA
          // ================================

          await t.test(
            "Outdated terms block assistant",
            async () => {
              await prisma.user.update({
                where: {
                  id: userA.id,
                },

                data: {
                  termsAccepted: true,

                  termsAcceptedAt:
                    validTermsDate,

                  termsAcceptedVersion:
                    OLD_TERMS_VERSION,
                },
              });

              const result = await request(
                "/api/terms",
                "GET",
                userA.token
              );

              assert.equal(result.status, 200);

              assert.equal(
                result.data.accepted,
                false
              );

              assert.equal(
                result.data.acceptedVersion,
                OLD_TERMS_VERSION
              );

              await assertTermsBlocked(
                userA.token
              );
            }
          );

          // ================================
          // 10. VERSÃO AUSENTE
          // ================================

          await t.test(
            "Missing terms version blocks assistant",
            async () => {
              await prisma.user.update({
                where: {
                  id: userA.id,
                },

                data: {
                  termsAccepted: true,

                  termsAcceptedAt:
                    validTermsDate,

                  termsAcceptedVersion: null,
                },
              });

              await assertTermsBlocked(
                userA.token
              );
            }
          );

          // ================================
          // 11. DATA AUSENTE
          // ================================

          await t.test(
            "Missing acceptance date blocks assistant",
            async () => {
              await prisma.user.update({
                where: {
                  id: userA.id,
                },

                data: {
                  termsAccepted: true,
                  termsAcceptedAt: null,

                  termsAcceptedVersion:
                    TERMS_VERSION,
                },
              });

              const result = await request(
                "/api/terms",
                "GET",
                userA.token
              );

              assert.equal(result.status, 200);

              assert.equal(
                result.data.accepted,
                false
              );

              assert.equal(
                result.data.acceptedAt,
                null
              );

              await assertTermsBlocked(
                userA.token
              );
            }
          );

          // ================================
          // 12. DATA FUTURA
          // ================================

          await t.test(
            "Future acceptance date blocks assistant",
            async () => {
              await prisma.user.update({
                where: {
                  id: userA.id,
                },

                data: {
                  termsAccepted: true,

                  termsAcceptedAt:
                    new Date(
                      Date.now() + 86_400_000
                    ),

                  termsAcceptedVersion:
                    TERMS_VERSION,
                },
              });

              const result = await request(
                "/api/terms",
                "GET",
                userA.token
              );

              assert.equal(result.status, 200);

              assert.equal(
                result.data.accepted,
                false
              );

              await assertTermsBlocked(
                userA.token
              );
            }
          );

          // ================================
          // 13. TIMESTAMP ZERO
          // ================================

          await t.test(
            "Epoch acceptance date blocks assistant",
            async () => {
              await prisma.user.update({
                where: {
                  id: userA.id,
                },

                data: {
                  termsAccepted: true,

                  termsAcceptedAt:
                    new Date(0),

                  termsAcceptedVersion:
                    TERMS_VERSION,
                },
              });

              await assertTermsBlocked(
                userA.token
              );
            }
          );

          // ================================
          // 14. REJEITAR VERSÃO ANTIGA
          // ================================

          await t.test(
            "POST rejects outdated terms version",
            async () => {
              const before =
                await readTerms(userA.id);

              const result = await request(
                "/api/terms",
                "POST",
                userA.token,
                {
                  accepted: true,
                  version: OLD_TERMS_VERSION,
                }
              );

              assert.equal(result.status, 400);

              assert.equal(
                result.data.code,
                "TERMS_ACCEPTANCE_REQUIRED"
              );

              assert.equal(
                result.data.currentVersion,
                TERMS_VERSION
              );

              assert.deepEqual(
                await readTerms(userA.id),
                before
              );
            }
          );

          // ================================
          // 15. REJEITAR ACEITE FALSO
          // ================================

          await t.test(
            "POST rejects false acceptance",
            async () => {
              const before =
                await readTerms(userA.id);

              const result = await request(
                "/api/terms",
                "POST",
                userA.token,
                {
                  accepted: false,
                  version: TERMS_VERSION,
                }
              );

              assert.equal(result.status, 400);

              assert.equal(
                result.data.code,
                "TERMS_ACCEPTANCE_REQUIRED"
              );

              assert.deepEqual(
                await readTerms(userA.id),
                before
              );
            }
          );

          // ================================
          // 16. REJEITAR USER ID ADICIONAL
          // ================================

          await t.test(
            "POST rejects additional userId",
            async () => {
              const beforeA =
                await readTerms(userA.id);

              const beforeB =
                await readTerms(userB.id);

              const result = await request(
                "/api/terms",
                "POST",
                userA.token,
                {
                  accepted: true,

                  version: TERMS_VERSION,

                  userId: userB.id,
                }
              );

              assert.equal(result.status, 400);

              assert.equal(
                result.data.code,
                "TERMS_ACCEPTANCE_REQUIRED"
              );

              assert.deepEqual(
                await readTerms(userA.id),
                beforeA
              );

              assert.deepEqual(
                await readTerms(userB.id),
                beforeB
              );
            }
          );

          // ================================
          // 17. REGULARIZAR ACEITE
          // ================================

          await t.test(
            "POST regularizes invalid terms",
            async () => {
              const before = Date.now();

              const result = await request(
                "/api/terms",
                "POST",
                userA.token,
                {
                  accepted: true,
                  version: TERMS_VERSION,
                }
              );

              assert.equal(result.status, 200);

              assert.equal(
                result.data.accepted,
                true
              );

              assert.equal(
                result.data.acceptedVersion,
                TERMS_VERSION
              );

              assert.equal(
                result.data.currentVersion,
                TERMS_VERSION
              );

              assert.equal(
                typeof result.data.acceptedAt,
                "string"
              );

              const timestamp = Date.parse(
                result.data.acceptedAt
              );

              assert.ok(
                Number.isFinite(timestamp)
              );

              assert.ok(timestamp >= before);

              assert.ok(
                timestamp <= Date.now()
              );

              const persisted =
                await readTerms(userA.id);

              assert.equal(
                persisted.termsAccepted,
                true
              );

              assert.equal(
                persisted.termsAcceptedVersion,
                TERMS_VERSION
              );

              assert.equal(
                persisted.termsAcceptedAt
                  ?.toISOString(),
                result.data.acceptedAt
              );
            }
          );

          // ================================
          // 18. IDEMPOTÊNCIA
          // ================================

          await t.test(
            "Repeated acceptance preserves date",
            async () => {
              const before =
                await readTerms(userA.id);

              assert.equal(
                before.termsAccepted,
                true
              );

              assert.ok(
                before.termsAcceptedAt
              );

              const result = await request(
                "/api/terms",
                "POST",
                userA.token,
                {
                  accepted: true,
                  version: TERMS_VERSION,
                }
              );

              assert.equal(result.status, 200);

              assert.equal(
                result.data.accepted,
                true
              );

              assert.equal(
                result.data.acceptedAt,
                before.termsAcceptedAt
                  .toISOString()
              );

              assert.deepEqual(
                await readTerms(userA.id),
                before
              );
            }
          );

          // ================================
          // 19. ISOLAMENTO ENTRE USUÁRIOS
          // ================================

          await t.test(
            "User A acceptance does not change user B",
            async () => {
              const result = await request(
                "/api/terms",
                "GET",
                userB.token
              );

              assert.equal(result.status, 200);

              assert.equal(
                result.data.accepted,
                true
              );

              assert.deepEqual(
                await readTerms(userB.id),
                originalUserB
              );

              assert.equal(
                result.data.acceptedAt,
                originalUserB.termsAcceptedAt
                  ?.toISOString()
              );
            }
          );

          // ================================
          // 20. RECUPERAR ACESSO À IA
          // ================================

          await t.test(
            "Assistant works after terms acceptance",
            async () => {
              assert.equal(
                server.provider.getStats().started,
                0
              );

              const result =
                await requestAssistant(
                  userA.token
                );

              assert.equal(result.status, 200);

              assert.equal(
                result.data.reply,
                MOCK_REPLY
              );

              const stats =
                server.provider.getStats();

              assert.equal(stats.started, 1);

              assert.equal(stats.completed, 1);

              assert.equal(stats.active, 0);
            }
          );

          // ================================
          // 21. PRIORIDADE DOS TERMOS
          // ================================

          await t.test(
            "Invalid terms take priority over invalid consent",
            async () => {
              await prisma.user.update({
                where: {
                  id: userC.id,
                },

                data: {
                  termsAccepted: false,
                  termsAcceptedAt: null,
                  termsAcceptedVersion: null,

                  aiConsent: false,
                  aiConsentAt: null,
                  aiConsentVersion: null,
                },
              });

              await assertTermsBlocked(
                userC.token
              );
            }
          );

          // ================================
          // 22. ESTATÍSTICAS FINAIS
          // ================================

          const finalStats =
            server.provider.getStats();

          assert.equal(
            finalStats.started,
            1
          );

          assert.equal(
            finalStats.completed,
            1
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
          await server.close();
        }

      } finally {

        // Remover somente os usuários
        // fictícios criados nesta execução.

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
