
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  createMockAssistantProvider,
  type MockScenario,
} from "./assistantProvider.mock";

// ==========================================
// 1. PROTEGER AMBIENTE DE TESTES
// ==========================================

if (process.env.NODE_ENV !== "test") {
  throw new Error(
    "Execute os testes com NODE_ENV=test."
  );
}

// ==========================================
// 2. REQUISIÇÃO FICTÍCIA
// ==========================================

function createRequest(
  signal: AbortSignal =
    new AbortController().signal
) {
  return {
    prompt: JSON.stringify({
      financialContext: {
        income: 5000,
        expenses: 1200,
        balance: 3800,
      },

      conversationHistory: [],

      currentQuestion:
        "Analise minhas finanças.",
    }),

    systemInstruction:
      "Forneça orientações educativas.",

    signal,
  };
}

// ==========================================
// 3. RESPOSTA NORMAL
// ==========================================

test("Retorna uma resposta válida", async () => {
  const provider =
    createMockAssistantProvider({
      scenario: "success",
      delayMs: 0,
      reply: "Resposta de teste.",
    });

  const reply = await provider.generate(
    createRequest()
  );

  assert.equal(
    reply,
    "Resposta de teste."
  );

  assert.deepEqual(
    provider.getStats(),
    {
      started: 1,
      completed: 1,
      failed: 0,
      aborted: 0,
      active: 0,
      peakActive: 1,
    }
  );
});

// ==========================================
// 4. PROVEDOR NÃO CONFIGURADO
// ==========================================

test("Identifica provedor não configurado", async () => {
  const provider =
    createMockAssistantProvider({
      configured: false,
    });

  assert.equal(
    provider.isConfigured(),
    false
  );

  await assert.rejects(
    provider.generate(createRequest()),
    { status: 503 }
  );

  assert.equal(
    provider.getStats().active,
    0
  );

  assert.equal(
    provider.getStats().failed,
    1
  );
});

// ==========================================
// 5. RESPOSTA VAZIA
// ==========================================

test("Simula uma resposta vazia", async () => {
  const provider =
    createMockAssistantProvider({
      scenario: "empty",
      delayMs: 0,
    });

  const reply = await provider.generate(
    createRequest()
  );

  assert.equal(reply, "");

  assert.equal(
    provider.getStats().active,
    0
  );
});

// ==========================================
// 6. ERROS DO PROVEDOR
// ==========================================

const errorScenarios: {
  scenario: MockScenario;
  status: number;
}[] = [
  {
    scenario: "unavailable",
    status: 503,
  },
  {
    scenario: "rate-limit",
    status: 429,
  },
  {
    scenario: "unauthorized",
    status: 401,
  },
  {
    scenario: "forbidden",
    status: 403,
  },
  {
    scenario: "model-not-found",
    status: 404,
  },
  {
    scenario: "provider-timeout",
    status: 504,
  },
];

for (const item of errorScenarios) {
  test(
    `Simula erro ${item.status}`,
    async () => {
      const provider =
        createMockAssistantProvider({
          scenario: item.scenario,
          delayMs: 0,
        });

      await assert.rejects(
        provider.generate(createRequest()),
        {
          status: item.status,
        }
      );

      const stats = provider.getStats();

      assert.equal(stats.started, 1);
      assert.equal(stats.failed, 1);
      assert.equal(stats.completed, 0);
      assert.equal(stats.active, 0);
    }
  );
}

// ==========================================
// 7. ERRO INESPERADO
// ==========================================

test("Trata erro inesperado", async () => {
  const provider =
    createMockAssistantProvider({
      scenario: "unexpected-error",
      delayMs: 0,
    });

  await assert.rejects(
    provider.generate(createRequest()),
    {
      message: "Erro inesperado simulado.",
    }
  );

  assert.equal(
    provider.getStats().failed,
    1
  );

  assert.equal(
    provider.getStats().active,
    0
  );
});

// ==========================================
// 8. CANCELAMENTO DURANTE PROCESSAMENTO
// ==========================================

test("Cancela uma operação ativa", async () => {
  const controller =
    new AbortController();

  const provider =
    createMockAssistantProvider({
      scenario: "slow",
      delayMs: 10_000,
    });

  const pending = provider.generate(
    createRequest(controller.signal)
  );

  assert.equal(
    provider.getStats().active,
    1
  );

  controller.abort();

  await assert.rejects(pending, {
    name: "AbortError",
  });

  const stats = provider.getStats();

  assert.equal(stats.aborted, 1);
  assert.equal(stats.active, 0);
  assert.equal(stats.completed, 0);
  assert.equal(stats.failed, 0);
});

// ==========================================
// 9. CANCELAMENTO ANTERIOR AO ENVIO
// ==========================================

test("Rejeita um signal já cancelado", async () => {
  const controller =
    new AbortController();

  controller.abort();

  const provider =
    createMockAssistantProvider({
      delayMs: 0,
    });

  await assert.rejects(
    provider.generate(
      createRequest(controller.signal)
    ),
    {
      name: "AbortError",
    }
  );

  assert.equal(
    provider.getStats().aborted,
    1
  );

  assert.equal(
    provider.getStats().active,
    0
  );
});

// ==========================================
// 10. CONTAGEM DE CONCORRÊNCIA
// ==========================================

test("Registra chamadas simultâneas", async () => {
  const provider =
    createMockAssistantProvider({
      delayMs: 100,
    });

  const pending = [
    provider.generate(createRequest()),
    provider.generate(createRequest()),
    provider.generate(createRequest()),
  ];

  assert.equal(
    provider.getStats().active,
    3
  );

  await Promise.all(pending);

  const stats = provider.getStats();

  assert.equal(stats.started, 3);
  assert.equal(stats.completed, 3);
  assert.equal(stats.peakActive, 3);
  assert.equal(stats.active, 0);
});

// ==========================================
// 11. INSPEÇÃO DO CONTEXTO
// ==========================================

test("Permite inspecionar o contexto fictício", async () => {
  let inspected = false;

  const provider =
    createMockAssistantProvider({
      delayMs: 0,

      inspectRequest(request) {
        const payload =
          JSON.parse(request.prompt);

        assert.equal(
          payload.financialContext.income,
          5000
        );

        assert.equal(
          payload.financialContext.balance,
          3800
        );

        assert.equal(
          payload.currentQuestion,
          "Analise minhas finanças."
        );

        assert.equal(
          request.systemInstruction,
          "Forneça orientações educativas."
        );

        inspected = true;
      },
    });

  await provider.generate(createRequest());

  assert.equal(inspected, true);
});

// ==========================================
// 12. VALIDAÇÃO DO TEMPO
// ==========================================

test("Rejeita tempos de simulação inválidos", () => {
  for (const delayMs of [
    -1,
    60_001,
    1.5,
    Infinity,
    NaN,
  ]) {
    assert.throws(() =>
      createMockAssistantProvider({
        delayMs,
      })
    );
  }
});

// ==========================================
// 13. BLOQUEIO EM PRODUÇÃO
// ==========================================

test("Impede criação do mock em produção", () => {
  const previousEnv =
    process.env.NODE_ENV;

  try {
    process.env.NODE_ENV = "production";

    assert.throws(
      () => createMockAssistantProvider(),
      /ambiente de testes/
    );
  } finally {
    if (previousEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousEnv;
    }
  }
});
