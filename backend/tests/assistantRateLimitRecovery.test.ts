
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
// FINANTECH AI - RATE LIMIT RECOVERY
// ==========================================

const ONE_MINUTE = 60_000;
const ONE_DAY = 24 * 60 * 60 * 1_000;

test(
  "Recuperação e isolamento dos limitadores",
  { timeout: 120_000 },
  async (t) => {
    assert.equal(process.env.NODE_ENV, "test");

    // Simula apenas o relógio.
    // Os temporizadores HTTP continuam reais.

    t.mock.timers.enable({
      apis: ["Date"],
      now: Date.now(),
    });

    const app = express();

    app.disable("x-powered-by");
    app.set("trust proxy", false);

    let processedRequests = 0;

    app.use((req: AuthRequest, _res, next) => {
      req.userId = req.header("x-test-user");

      next();
    });

    const complete: express.RequestHandler = (
      _req,
      res
    ) => {
      processedRequests++;

      res.status(200).json({
        success: true,
      });
    };

    // Limitadores reais, executados isoladamente.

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

    // Mesma ordem utilizada pelo Assistente IA.

    app.post(
      "/combined",
      assistantMinuteLimiter,
      assistantDailyLimiter,
      assistantGlobalMinuteLimiter,
      assistantGlobalDailyLimiter,
      complete
    );

    const server = createServer(app);

    try {
      await new Promise<void>((resolve, reject) => {
        server.once("error", reject);

        server.listen(0, "127.0.0.1", () => {
          server.off("error", reject);

          resolve();
        });
      });

      const address =
        server.address() as AddressInfo;

      assert.equal(
        address.address,
        "127.0.0.1"
      );

      const baseUrl =
        `http://127.0.0.1:${address.port}`;

      // ======================================
      // FUNÇÕES AUXILIARES
      // ======================================

      function advanceTime(milliseconds: number) {
        t.mock.timers.setTime(
          Date.now() + milliseconds
        );
      }

      async function request(
        endpoint: string,
        userId: string,
        expectedStatus: number
      ) {
        const before = processedRequests;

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

        assert.equal(
          response.status,
          expectedStatus,
          JSON.stringify(body)
        );

        if (expectedStatus === 200) {
          assert.equal(body.success, true);

          assert.equal(
            processedRequests,
            before + 1
          );
        } else {
          assert.equal(
            processedRequests,
            before
          );

          assert.equal(
            typeof body.message,
            "string"
          );

          assert.ok(
            Number(
              response.headers.get("retry-after")
            ) > 0
          );
        }

        return response.headers;
      }

      async function exhaust(
        endpoint: string,
        userId: string,
        limit: number
      ) {
        for (let i = 0; i < limit; i++) {
          await request(
            endpoint,
            userId,
            200
          );
        }

        await request(
          endpoint,
          userId,
          429
        );
      }

      // ======================================
      // 1. RECUPERAÇÃO INDIVIDUAL POR MINUTO
      // ======================================

      await t.test(
        "Renova a cota individual após um minuto",
        async () => {
          const user = "recovery-minute-a";

          await exhaust(
            "/user-minute",
            user,
            ASSISTANT_CONFIG.requestsPerMinute
          );

          // Ainda não expirou.

          advanceTime(ONE_MINUTE - 1_000);

          await request(
            "/user-minute",
            user,
            429
          );

          // Ultrapassa a janela.

          advanceTime(2_000);

          await request(
            "/user-minute",
            user,
            200
          );
        }
      );

      // ======================================
      // 2. RECUPERAÇÃO INDIVIDUAL DIÁRIA
      // ======================================

      await t.test(
        "Renova a cota individual após 24 horas",
        async () => {
          const user = "recovery-day-a";

          await exhaust(
            "/user-day",
            user,
            ASSISTANT_CONFIG.requestsPerDay
          );

          advanceTime(ONE_DAY - 1_000);

          await request(
            "/user-day",
            user,
            429
          );

          advanceTime(2_000);

          await request(
            "/user-day",
            user,
            200
          );
        }
      );

      // ======================================
      // 3. RECUPERAÇÃO GLOBAL POR MINUTO
      // ======================================

      await t.test(
        "Renova a cota global após um minuto",
        async () => {
          await exhaust(
            "/global-minute",
            "recovery-global-minute-a",
            ASSISTANT_CONFIG.globalRequestsPerMinute
          );

          advanceTime(ONE_MINUTE - 1_000);

          await request(
            "/global-minute",
            "recovery-global-minute-b",
            429
          );

          advanceTime(2_000);

          await request(
            "/global-minute",
            "recovery-global-minute-b",
            200
          );
        }
      );

      // ======================================
      // 4. RECUPERAÇÃO GLOBAL DIÁRIA
      // ======================================

      await t.test(
        "Renova a cota global após 24 horas",
        async () => {
          await exhaust(
            "/global-day",
            "recovery-global-day-a",
            ASSISTANT_CONFIG.globalRequestsPerDay
          );

          advanceTime(ONE_DAY - 1_000);

          await request(
            "/global-day",
            "recovery-global-day-b",
            429
          );

          advanceTime(2_000);

          await request(
            "/global-day",
            "recovery-global-day-b",
            200
          );
        }
      );

      // ======================================
      // 5. ISOLAMENTO TEMPORAL ENTRE USUÁRIOS
      // ======================================

      await t.test(
        "Renovação de A não antecipa a renovação de B",
        async () => {
          const userA = "isolation-recovery-a";
          const userB = "isolation-recovery-b";

          await exhaust(
            "/user-minute",
            userA,
            ASSISTANT_CONFIG.requestsPerMinute
          );

          advanceTime(30_000);

          await exhaust(
            "/user-minute",
            userB,
            ASSISTANT_CONFIG.requestsPerMinute
          );

          advanceTime(31_000);

          // A já recuperou a cota.

          await request(
            "/user-minute",
            userA,
            200
          );

          // B ainda permanece bloqueado.

          await request(
            "/user-minute",
            userB,
            429
          );

          advanceTime(30_000);

          await request(
            "/user-minute",
            userB,
            200
          );
        }
      );

      // ======================================
      // 6. MINUTO NÃO RENOVA LIMITE DIÁRIO
      // ======================================

      await t.test(
        "Renovação por minuto preserva bloqueio diário",
        async () => {
          const user = "isolation-minute-day";

          await exhaust(
            "/user-day",
            user,
            ASSISTANT_CONFIG.requestsPerDay
          );

          await exhaust(
            "/user-minute",
            user,
            ASSISTANT_CONFIG.requestsPerMinute
          );

          advanceTime(ONE_MINUTE + 1_000);

          await request(
            "/user-minute",
            user,
            200
          );

          await request(
            "/user-day",
            user,
            429
          );

          // A rota combinada também deve bloquear.

          const headers = await request(
            "/combined",
            user,
            429
          );

          assert.ok(
            headers
              .get("ratelimit-policy")
              ?.includes("assistant-user-day")
          );
        }
      );

      // ======================================
      // 7. RECUPERAÇÃO GLOBAL E LIMITE INDIVIDUAL
      // ======================================

      await t.test(
        "Renovação global não libera cota individual",
        async () => {
          const user = "isolation-global-user";

          advanceTime(ONE_DAY + 1_000);

          await exhaust(
            "/global-minute",
            "global-window-owner",
            ASSISTANT_CONFIG.globalRequestsPerMinute
          );

          advanceTime(30_000);

          await exhaust(
            "/user-minute",
            user,
            ASSISTANT_CONFIG.requestsPerMinute
          );

          advanceTime(31_000);

          await request(
            "/global-minute",
            "global-window-new-user",
            200
          );

          await request(
            "/user-minute",
            user,
            429
          );

          await request(
            "/combined",
            user,
            429
          );
        }
      );

      // ======================================
      // 8. RECUPERAÇÃO COMPLETA
      // ======================================

      await t.test(
        "Processamento normal após renovação completa",
        async () => {
          advanceTime(ONE_DAY + 1_000);

          const user = "isolation-global-user";

          for (
            let i = 0;
            i < ASSISTANT_CONFIG.requestsPerMinute;
            i++
          ) {
            await request(
              "/combined",
              user,
              200
            );
          }

          await request(
            "/combined",
            user,
            429
          );

          // Outro usuário mantém sua própria cota.

          await request(
            "/combined",
            "recovery-final-user",
            200
          );
        }
      );

    } finally {
      t.mock.timers.reset();

      if (server.listening) {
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
  }
);

