
import assert from "node:assert/strict";

import test from "node:test";

import {
  configureTestEnvironment,
} from "./testEnvironment";

import {
  startTestServer,
} from "./testServer";

// ==========================================
// FINANTECH AI - TEST SERVER VALIDATION
// ==========================================

test(
  "Valida o servidor HTTP isolado",
  {
    timeout: 30_000,
  },

  async () => {
    configureTestEnvironment();

    const { prisma } = await import(
      "../src/lib/prisma.js"
    );

    try {
      const server = await startTestServer({
        scenario: "success",
        delayMs: 0,
      });

      try {
        // ==================================
        // 1. ENDEREÇO E PORTA
        // ==================================

        assert.ok(server.port > 0);

        assert.equal(
          server.baseUrl,
          `http://127.0.0.1:${server.port}`
        );

        // ==================================
        // 2. HEALTH CHECK
        // ==================================

        const health = await fetch(
          `${server.baseUrl}/api/health`,
          {
            signal: AbortSignal.timeout(5000),
          }
        );

        assert.equal(health.status, 200);

        assert.deepEqual(
          await health.json(),
          {
            status: "ok",
            environment: "test",
          }
        );

        // ==================================
        // 3. CABEÇALHOS DE SEGURANÇA
        // ==================================

        assert.equal(
          health.headers.get("cache-control"),
          "no-store"
        );

        assert.equal(
          health.headers.get("x-powered-by"),
          null
        );

        assert.equal(
          health.headers.get(
            "x-content-type-options"
          ),
          "nosniff"
        );

        // ==================================
        // 4. ROTA INEXISTENTE
        // ==================================

        const notFound = await fetch(
          `${server.baseUrl}/api/inexistente`,
          {
            signal: AbortSignal.timeout(5000),
          }
        );

        assert.equal(
          notFound.status,
          404
        );

        await notFound.json();

        // ==================================
        // 5. CHAT SEM AUTENTICAÇÃO
        // ==================================

        const unauthorized = await fetch(
          `${server.baseUrl}/api/assistant/chat`,
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json",
            },

            body: JSON.stringify({
              message: "Pergunta ficticia.",
              history: [],
            }),

            signal: AbortSignal.timeout(5000),
          }
        );

        assert.equal(
          unauthorized.status,
          401
        );

        await unauthorized.json();

        // ==================================
        // 6. JSON INVÁLIDO
        // ==================================

        const invalidJson = await fetch(
          `${server.baseUrl}/api/assistant/chat`,
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json",
            },

            body: '{"message":',

            signal: AbortSignal.timeout(5000),
          }
        );

        assert.equal(
          invalidJson.status,
          400
        );

        await invalidJson.json();

        // ==================================
        // 7. LIMITE DO CORPO HTTP
        // ==================================

        const oversized = await fetch(
          `${server.baseUrl}/api/assistant/chat`,
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json",
            },

            body: JSON.stringify({
              message: "a".repeat(120_000),
              history: [],
            }),

            signal: AbortSignal.timeout(5000),
          }
        );

        assert.equal(
          oversized.status,
          413
        );

        await oversized.json();

        // ==================================
        // 8. PROVEDOR NÃO ACIONADO
        // ==================================

        const stats =
          server.provider.getStats();

        assert.equal(stats.started, 0);

        assert.equal(stats.active, 0);

        assert.equal(
          process.env.GEMINI_API_KEY,
          ""
        );

        console.log(
          "[Test Server] Protecoes HTTP validadas."
        );

      } finally {
        await server.close();
      }

      // ====================================
      // 9. ENCERRAMENTO IDEMPOTENTE
      // ====================================

      await server.close();

      // ====================================
      // 10. SERVIDOR INDISPONÍVEL
      // ====================================

      await assert.rejects(
        fetch(
          `${server.baseUrl}/api/health`,
          {
            signal: AbortSignal.timeout(2000),
          }
        )
      );

      console.log(
        "[Test Server] Encerramento validado."
      );

    } finally {
      await prisma.$disconnect();
    }
  }
);
