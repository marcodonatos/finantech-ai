
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  randomBytes,
  randomUUID,
} from "node:crypto";

import jwt from "jsonwebtoken";

import {
  configureTestEnvironment,
} from "./testEnvironment";

import {
  createTestFixtures,
  type TestFixtures,
} from "./testFixtures";

import {
  startTestServer,
  type TestServer,
} from "./testServer";

// ==========================================
// FINANTECH AI - SESSION INTEGRATION TESTS
// ==========================================

const TEST_TIMEOUT_MS = 240_000;

const REQUEST_TIMEOUT_MS = 15_000;

const MOCK_REPLY =
  "Sessao autenticada com sucesso.";

// ==========================================
// 1. ADULTERAR ASSINATURA JWT
// ==========================================

function tamperSignature(
  token: string
): string {
  const parts = token.split(".");

  const header = parts[0];
  const payload = parts[1];
  const signature = parts[2];

  if (
    parts.length !== 3 ||
    !header ||
    !payload ||
    !signature
  ) {
    throw new Error(
      "[Session Test] JWT de teste invalido."
    );
  }

  const replacement =
    signature[0] === "A" ? "B" : "A";

  const modifiedSignature =
    replacement + signature.slice(1);

  return [
    header,
    payload,
    modifiedSignature,
  ].join(".");
}

// ==========================================
// 2. ENVIAR REQUISICAO AO ASSISTENTE
// ==========================================

async function requestAssistant(
  server: TestServer,
  authorization?: string
): Promise<{
  status: number;
  data: unknown;
}> {
  const headers = new Headers({
    "Content-Type": "application/json",
  });

  if (authorization !== undefined) {
    headers.set(
      "Authorization",
      authorization
    );
  }

  const response = await fetch(
    `${server.baseUrl}/api/assistant/chat`,
    {
      method: "POST",

      headers,

      body: JSON.stringify({
        message:
          "Qual e o meu saldo financeiro?",
        history: [],
      }),

      signal: AbortSignal.timeout(
        REQUEST_TIMEOUT_MS
      ),

      redirect: "error",
    }
  );

  const data: unknown =
    await response.json();

  return {
    status: response.status,
    data,
  };
}

// ==========================================
// 3. VALIDAR BLOQUEIO DE AUTENTICACAO
// ==========================================

async function assertUnauthorized(
  server: TestServer,
  authorization?: string,
  expectedCode?: string
): Promise<void> {
  const before =
    server.provider.getStats().started;

  const result =
    await requestAssistant(
      server,
      authorization
    );

  assert.equal(
    result.status,
    401,
    "A sessao invalida deveria ser bloqueada."
  );

  assert.ok(
    result.data !== null &&
    typeof result.data === "object" &&
    !Array.isArray(result.data)
  );

  const data =
    result.data as Record<string, unknown>;

  assert.equal(
    typeof data.message,
    "string"
  );

  assert.ok(
    !("reply" in data),
    "Uma sessao invalida nao pode receber resposta da IA."
  );

  if (expectedCode !== undefined) {
    assert.equal(
      data.code,
      expectedCode
    );
  }

  assert.equal(
    server.provider.getStats().started,
    before,
    "O provedor de IA nao deveria ser acionado."
  );
}

// ==========================================
// 4. TESTE DE INTEGRACAO
// ==========================================

test(
  "Assistente IA - autenticacao e sessoes expiradas",
  {
    timeout: TEST_TIMEOUT_MS,
  },
  async (t) => {
    configureTestEnvironment();

    const { prisma } = await import(
      "../src/lib/prisma.js"
    );

    let fixtures: TestFixtures | undefined;

    let server: TestServer | undefined;

    try {
      const secret =
        process.env.JWT_SECRET;

      assert.ok(
        secret &&
        Buffer.byteLength(
          secret,
          "utf8"
        ) >= 32,
        "JWT_SECRET de teste invalido."
      );

      assert.equal(
        secret,
        secret.trim(),
        "A chave JWT deve ser consistente com as fixtures."
      );

      fixtures =
        await createTestFixtures();

      const userA = fixtures.users[0];
      const userB = fixtures.users[1];
      const userC = fixtures.users[2];
      const userD = fixtures.users[3];

      assert.ok(userA);
      assert.ok(userB);
      assert.ok(userC);
      assert.ok(userD);

      const testServer =
        await startTestServer({
          scenario: "success",
          delayMs: 50,
          reply: MOCK_REPLY,
        });

      server = testServer;

      const now =
        Math.floor(Date.now() / 1000);

      const sign = (
        payload: Record<string, unknown>
      ): string =>
        jwt.sign(
          payload,
          secret,
          {
            algorithm: "HS256",
          }
        );

      // ====================================
      // CENARIO 01 - SEM TOKEN
      // ====================================

      await t.test(
        "01 - Rejeitar requisicao sem token",
        async () => {
          await assertUnauthorized(
            testServer
          );
        }
      );

      // ====================================
      // CENARIO 02 - CABECALHO INVALIDO
      // ====================================

      await t.test(
        "02 - Rejeitar cabecalho invalido",
        async () => {
          await assertUnauthorized(
            testServer,
            `Basic ${userA.token}`
          );
        }
      );

      // ====================================
      // CENARIO 03 - TOKEN MALFORMADO
      // ====================================

      await t.test(
        "03 - Rejeitar token malformado",
        async () => {
          await assertUnauthorized(
            testServer,
            "Bearer token-invalido"
          );
        }
      );

      // ====================================
      // CENARIO 04 - TOKEN EXPIRADO
      // ====================================

      await t.test(
        "04 - Rejeitar token expirado",
        async () => {
          const token = sign({
            sub: userA.id,
            iat: now - 3600,
            exp: now - 1,
          });

          await assertUnauthorized(
            testServer,
            `Bearer ${token}`
          );
        }
      );

      // ====================================
      // CENARIO 05 - ASSINATURA ADULTERADA
      // ====================================

      await t.test(
        "05 - Rejeitar assinatura adulterada",
        async () => {
          const token =
            tamperSignature(userA.token);

          await assertUnauthorized(
            testServer,
            `Bearer ${token}`
          );
        }
      );

      // ====================================
      // CENARIO 06 - CHAVE INCORRETA
      // ====================================

      await t.test(
        "06 - Rejeitar chave incorreta",
        async () => {
          const wrongSecret =
            randomBytes(64).toString("hex");

          assert.notEqual(
            wrongSecret,
            secret
          );

          const token = jwt.sign(
            {},
            wrongSecret,
            {
              subject: userA.id,
              algorithm: "HS256",
              expiresIn: "1h",
            }
          );

          await assertUnauthorized(
            testServer,
            `Bearer ${token}`
          );
        }
      );

      // ====================================
      // CENARIO 07 - ALGORITMO INVALIDO
      // ====================================

      await t.test(
        "07 - Rejeitar algoritmo HS384",
        async () => {
          const token = jwt.sign(
            {},
            secret,
            {
              subject: userA.id,
              algorithm: "HS384",
              expiresIn: "1h",
            }
          );

          await assertUnauthorized(
            testServer,
            `Bearer ${token}`
          );
        }
      );

      // ====================================
      // CENARIO 08 - AUSENCIA DE SUB
      // ====================================

      await t.test(
        "08 - Rejeitar token sem sub",
        async () => {
          const token = sign({
            iat: now,
            exp: now + 3600,
          });

          await assertUnauthorized(
            testServer,
            `Bearer ${token}`
          );
        }
      );

      // ====================================
      // CENARIO 09 - UUID INVALIDO
      // ====================================

      await t.test(
        "09 - Rejeitar UUID invalido",
        async () => {
          const token = sign({
            sub: "usuario-invalido",
            iat: now,
            exp: now + 3600,
          });

          await assertUnauthorized(
            testServer,
            `Bearer ${token}`
          );
        }
      );

      // ====================================
      // CENARIO 10 - AUSENCIA DE EXP
      // ====================================

      await t.test(
        "10 - Rejeitar token sem exp",
        async () => {
          const token = sign({
            sub: userA.id,
            iat: now,
          });

          await assertUnauthorized(
            testServer,
            `Bearer ${token}`
          );
        }
      );

      // ====================================
      // CENARIO 11 - AUSENCIA DE IAT
      // ====================================

      await t.test(
        "11 - Rejeitar token sem iat",
        async () => {
          const token = jwt.sign(
            {
              sub: userA.id,
              exp: now + 3600,
            },
            secret,
            {
              algorithm: "HS256",
              noTimestamp: true,
            }
          );

          await assertUnauthorized(
            testServer,
            `Bearer ${token}`
          );
        }
      );

      // ====================================
      // CENARIO 12 - EMISSAO FUTURA
      // ====================================

      await t.test(
        "12 - Rejeitar emissao futura",
        async () => {
          const token = sign({
            sub: userA.id,
            iat: now + 600,
            exp: now + 4200,
          });

          await assertUnauthorized(
            testServer,
            `Bearer ${token}`
          );
        }
      );

      // ====================================
      // CENARIO 13 - DURACAO EXCESSIVA
      // ====================================

      await t.test(
        "13 - Rejeitar duracao superior a uma hora",
        async () => {
          const token = sign({
            sub: userA.id,
            iat: now,
            exp: now + 7200,
          });

          await assertUnauthorized(
            testServer,
            `Bearer ${token}`
          );
        }
      );

      // ====================================
      // CENARIO 14 - USUARIO INEXISTENTE
      // ====================================

      await t.test(
        "14 - Rejeitar usuario inexistente",
        async () => {
          const missingId = randomUUID();

          const existing =
            await prisma.user.findUnique({
              where: {
                id: missingId,
              },
              select: {
                id: true,
              },
            });

          assert.equal(existing, null);

          const token = sign({
            sub: missingId,
            iat: now,
            exp: now + 3600,
          });

          await assertUnauthorized(
            testServer,
            `Bearer ${token}`,
            "SESSION_INVALID"
          );
        }
      );

      // ====================================
      // CENARIO 15 - USUARIO EXCLUIDO
      // ====================================

      await t.test(
        "15 - Rejeitar JWT de usuario excluido",
        async () => {
          const existing =
            await prisma.user.findUnique({
              where: {
                id: userD.id,
              },
              select: {
                id: true,
              },
            });

          assert.ok(existing);

          const decoded = jwt.verify(
            userD.token,
            secret,
            {
              algorithms: ["HS256"],
              maxAge: "1h",
            }
          );

          assert.ok(
            typeof decoded === "object"
          );

          assert.equal(
            decoded.sub,
            userD.id
          );

          const deleted =
            await prisma.user.deleteMany({
              where: {
                id: userD.id,
              },
            });

          assert.equal(
            deleted.count,
            1
          );

          await assertUnauthorized(
            testServer,
            `Bearer ${userD.token}`,
            "SESSION_INVALID"
          );

          const remaining =
            await prisma.user.findUnique({
              where: {
                id: userC.id,
              },
              select: {
                id: true,
              },
            });

          assert.ok(
            remaining,
            "Outro usuario nao pode ser excluido."
          );
        }
      );

      // ====================================
      // CONFIRMAR AUSENCIA DE CHAMADAS A IA
      // ====================================

      assert.equal(
        testServer.provider.getStats().started,
        0,
        "Nenhuma sessao invalida pode acionar a IA."
      );

      // ====================================
      // CENARIO 16 - SESSAO VALIDA
      // ====================================

      await t.test(
        "16 - Autorizar usuario com JWT valido",
        async () => {
          const result =
            await requestAssistant(
              testServer,
              `Bearer ${userB.token}`
            );

          assert.equal(
            result.status,
            200
          );

          assert.deepEqual(
            result.data,
            {
              reply: MOCK_REPLY,
            }
          );
        }
      );

      // ====================================
      // 5. VALIDAR ESTATISTICAS DO PROVEDOR
      // ====================================

      const stats =
        testServer.provider.getStats();

      assert.equal(stats.started, 1);
      assert.equal(stats.completed, 1);
      assert.equal(stats.failed, 0);
      assert.equal(stats.aborted, 0);
      assert.equal(stats.active, 0);
      assert.equal(stats.peakActive, 1);

    } finally {
      // ====================================
      // 6. ENCERRAMENTO E LIMPEZA
      // ====================================

      try {
        if (server) {
          await server.close();
        }
      } finally {
        try {
          if (fixtures) {
            const ids =
              fixtures.users.map(
                (user) => user.id
              );

            await fixtures.cleanup();

            const remaining =
              await prisma.user.count({
                where: {
                  id: {
                    in: ids,
                  },
                },
              });

            assert.equal(
              remaining,
              0,
              "Os usuarios ficticios devem ser removidos."
            );
          }
        } finally {
          await prisma.$disconnect();
        }
      }
    }
  }
);
