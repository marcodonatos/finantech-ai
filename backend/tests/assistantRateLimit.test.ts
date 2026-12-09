
import assert from "node:assert/strict";
import { test } from "node:test";

import express from "express";

import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

import type {
  AuthRequest,
} from "../src/middlewares/authMiddleware";

import {
  ASSISTANT_CONFIG,
} from "../src/config/assistantConfig";

import {
  assistantMinuteLimiter,
  assistantDailyLimiter,
  assistantGlobalMinuteLimiter,
  assistantGlobalDailyLimiter,
} from "../src/middlewares/assistantRateLimit";

// ==========================================
// FINANTECH AI - RATE LIMIT TESTS
// ==========================================

test(
  "Limites individuais e globais do assistente",
  { timeout: 120_000 },
  async (t) => {
    assert.equal(
      process.env.NODE_ENV,
      "test",
      "Ambiente de testes obrigatório."
    );

    const app = express();

    app.disable("x-powered-by");
    app.set("trust proxy", false);

    let processedRequests = 0;

    // Identidade simulada exclusivamente
    // neste servidor local de testes.

    app.use((req: AuthRequest, _res, next) => {
      req.userId = req.header("x-test-user");

      next();
    });

    const complete: express.RequestHandler = (
      _req,
      res
    ) => {
      processedRequests += 1;

      res.status(200).json({
        success: true,
      });
    };

    // Cada limitador é testado isoladamente.

    app.post(
      "/user-minute",
      assistantMinuteLimiter,
      complete
    );

    app.post(
      "/user-day",
      assistantDailyLimiter,
      complete
    );

    app.post(
      "/global-minute",
      assistantGlobalMinuteLimiter,
      complete
    );

    app.post(
      "/global-day",
      assistantGlobalDailyLimiter,
      complete
    );

    const server = createServer(app);

    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);

      server.listen(0, "127.0.0.1", () => {
        server.off("error", reject);

        resolve();
      });
    });

    try {
      const address =
        server.address() as AddressInfo;

      assert.equal(
        address.address,
        "127.0.0.1"
      );

      const baseUrl =
        `http://127.0.0.1:${address.port}`;

      async function request(
        endpoint: string,
        userId: string
      ) {
        const response = await fetch(
          `${baseUrl}${endpoint}`,
          {
            method: "POST",

            headers: {
              "x-test-user": userId,
            },

            redirect: "error",

            signal: AbortSignal.timeout(5_000),
          }
        );

        const body = await response.json();

        return {
          status: response.status,
          headers: response.headers,
          body,
        };
      }

      async function assertAllowed(
        endpoint: string,
        userId: string
      ) {
        const before = processedRequests;

        const result = await request(
          endpoint,
          userId
        );

        assert.equal(result.status, 200);

        assert.equal(
          result.body.success,
          true
        );

        assert.equal(
          processedRequests,
          before + 1
        );

        return result;
      }

      async function assertBlocked(
        endpoint: string,
        userId: string
      ) {
        const before = processedRequests;

        const result = await request(
          endpoint,
          userId
        );

        assert.equal(result.status, 429);

        assert.equal(
          typeof result.body.message,
          "string"
        );

        assert.ok(
          result.body.message.length > 0
        );

        assert.equal(
          processedRequests,
          before,
          "Uma requisição bloqueada não pode chegar ao handler."
        );

        const retryAfter =
          result.headers.get("retry-after");

        assert.ok(retryAfter);

        assert.ok(
          Number.isFinite(Number(retryAfter))
        );

        assert.ok(Number(retryAfter) > 0);

        return result;
      }

      // ======================================
      // 1. CONFIGURAÇÕES
      // ======================================

      await t.test(
        "Configurações dos quatro limites",
        () => {
          assert.equal(
            ASSISTANT_CONFIG.requestsPerMinute,
            5
          );

          assert.equal(
            ASSISTANT_CONFIG.requestsPerDay,
            30
          );

          assert.equal(
            ASSISTANT_CONFIG.globalRequestsPerMinute,
            10
          );

          assert.equal(
            ASSISTANT_CONFIG.globalRequestsPerDay,
            100
          );
        }
      );

      // ======================================
      // 2. LIMITE INDIVIDUAL POR MINUTO
      // ======================================

      await t.test(
        "Permite cinco requisições individuais",
        async () => {
          for (
            let i = 0;
            i < ASSISTANT_CONFIG.requestsPerMinute;
            i++
          ) {
            await assertAllowed(
              "/user-minute",
              "minute-user-a"
            );
          }
        }
      );

      await t.test(
        "Bloqueia a sexta requisição individual",
        async () => {
          await assertBlocked(
            "/user-minute",
            "minute-user-a"
          );
        }
      );

      await t.test(
        "Preserva a cota de outro usuário",
        async () => {
          await assertAllowed(
            "/user-minute",
            "minute-user-b"
          );
        }
      );

      // ======================================
      // 3. LIMITE INDIVIDUAL DIÁRIO
      // ======================================

      await t.test(
        "Permite trinta requisições individuais diárias",
        async () => {
          for (
            let i = 0;
            i < ASSISTANT_CONFIG.requestsPerDay;
            i++
          ) {
            await assertAllowed(
              "/user-day",
              "daily-user-a"
            );
          }
        }
      );

      await t.test(
        "Bloqueia a 31ª requisição individual diária",
        async () => {
          await assertBlocked(
            "/user-day",
            "daily-user-a"
          );
        }
      );

      await t.test(
        "Preserva a cota diária de outro usuário",
        async () => {
          await assertAllowed(
            "/user-day",
            "daily-user-b"
          );
        }
      );

      // ======================================
      // 4. LIMITE GLOBAL POR MINUTO
      // ======================================

      await t.test(
        "Permite dez requisições globais",
        async () => {
          for (
            let i = 0;
            i < ASSISTANT_CONFIG.globalRequestsPerMinute;
            i++
          ) {
            await assertAllowed(
              "/global-minute",
              `global-minute-user-${i}`
            );
          }
        }
      );

      await t.test(
        "Bloqueia a 11ª requisição global",
        async () => {
          await assertBlocked(
            "/global-minute",
            "global-minute-extra"
          );
        }
      );

      await t.test(
        "Limite global afeta outros usuários",
        async () => {
          await assertBlocked(
            "/global-minute",
            "global-minute-new-user"
          );
        }
      );

      // ======================================
      // 5. LIMITE GLOBAL DIÁRIO
      // ======================================

      await t.test(
        "Permite cem requisições globais diárias",
        async () => {
          for (
            let i = 0;
            i < ASSISTANT_CONFIG.globalRequestsPerDay;
            i++
          ) {
            await assertAllowed(
              "/global-day",
              `global-daily-user-${i}`
            );
          }
        }
      );

      await t.test(
        "Bloqueia a 101ª requisição global diária",
        async () => {
          await assertBlocked(
            "/global-day",
            "global-daily-extra"
          );
        }
      );

      await t.test(
        "Limite diário global afeta novos usuários",
        async () => {
          await assertBlocked(
            "/global-day",
            "global-daily-new-user"
          );
        }
      );

      // ======================================
      // 6. CABEÇALHOS HTTP
      // ======================================

      await t.test(
        "Retorna cabeçalhos modernos de rate limit",
        async () => {
          const result = await assertAllowed(
            "/user-minute",
            "headers-user"
          );

          const rateLimit =
            result.headers.get("ratelimit");

          const policy =
            result.headers.get("ratelimit-policy");

          assert.ok(rateLimit);
          assert.ok(policy);

          assert.ok(
            policy.includes("assistant-user-minute")
          );

          assert.equal(
            result.headers.get("x-ratelimit-limit"),
            null
          );

          assert.equal(
            result.headers.get("x-ratelimit-remaining"),
            null
          );
        }
      );

      // ======================================
      // 7. INDEPENDÊNCIA DOS LIMITADORES
      // ======================================

      await t.test(
        "Limite individual por minuto não altera o diário",
        async () => {
          await assertAllowed(
            "/user-day",
            "minute-user-a"
          );
        }
      );

      await t.test(
        "Limite individual diário não altera o minuto",
        async () => {
          await assertAllowed(
            "/user-minute",
            "daily-user-a"
          );
        }
      );

      // ======================================
      // 8. ESTATÍSTICAS FINAIS
      // ======================================

      await t.test(
        "Somente requisições permitidas chegam ao handler",
        () => {
          const expected =
            ASSISTANT_CONFIG.requestsPerMinute +
            ASSISTANT_CONFIG.requestsPerDay +
            ASSISTANT_CONFIG.globalRequestsPerMinute +
            ASSISTANT_CONFIG.globalRequestsPerDay +
            5;

          assert.equal(
            processedRequests,
            expected
          );
        }
      );
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });

        server.closeAllConnections();
      });
    }
  }
);
