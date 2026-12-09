
import assert from "node:assert/strict";
import { test } from "node:test";

import type {
  Response,
  NextFunction,
} from "express";

import type {
  AuthRequest,
} from "../src/middlewares/authMiddleware";

import {
  assistantConcurrency,
  releaseAssistantRequest,
} from "../src/middlewares/assistantConcurrency";

import {
  ASSISTANT_CONFIG,
} from "../src/config/assistantConfig";

import {
  createMockAssistantProvider,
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
// 2. USUÁRIOS FICTÍCIOS
// ==========================================

const USER_A =
  "00000000-0000-4000-8000-000000000001";

const USER_B =
  "00000000-0000-4000-8000-000000000002";

const USER_C =
  "00000000-0000-4000-8000-000000000003";

const USER_D =
  "00000000-0000-4000-8000-000000000004";

// ==========================================
// 3. SIMULAR REQUISIÇÃO EXPRESS
// ==========================================

function createRequest(
  userId?: string
): AuthRequest {
  return {
    userId,
  } as AuthRequest;
}

// ==========================================
// 4. SIMULAR RESPOSTA EXPRESS
// ==========================================

function createResponse() {
  let statusCode = 200;

  let body: unknown;

  let nextCalls = 0;

  const response = {
    status(code: number) {
      statusCode = code;

      return response;
    },

    json(payload: unknown) {
      body = payload;

      return response;
    },
  };

  const next: NextFunction = () => {
    nextCalls += 1;
  };

  return {
    res: response as unknown as Response,

    next,

    getStatus: () => statusCode,

    getBody: () => body,

    getNextCalls: () => nextCalls,
  };
}

// ==========================================
// 5. EXECUTAR MIDDLEWARE
// ==========================================

function executeMiddleware(
  req: AuthRequest
) {
  const result = createResponse();

  assistantConcurrency(
    req,
    result.res,
    result.next
  );

  return result;
}

// ==========================================
// 6. VALIDAR REQUISIÇÃO AUTORIZADA
// ==========================================

function assertAllowed(
  result: ReturnType<
    typeof executeMiddleware
  >
) {
  assert.equal(
    result.getNextCalls(),
    1
  );

  assert.equal(
    result.getStatus(),
    200
  );

  assert.equal(
    result.getBody(),
    undefined
  );
}

// ==========================================
// 7. VALIDAR REQUISIÇÃO BLOQUEADA
// ==========================================

function assertBlocked(
  result: ReturnType<
    typeof executeMiddleware
  >,

  status: number,

  code?: string
) {
  assert.equal(
    result.getNextCalls(),
    0
  );

  assert.equal(
    result.getStatus(),
    status
  );

  if (code) {
    const body = result.getBody() as {
      code?: string;
    };

    assert.equal(body.code, code);
  }
}

// ==========================================
// 8. CONFIGURAÇÕES DE CONCORRÊNCIA
// ==========================================

test("Valida os limites de concorrência", () => {
  assert.equal(
    ASSISTANT_CONFIG.maxConcurrentRequestsPerUser,
    1
  );

  assert.equal(
    ASSISTANT_CONFIG.maxGlobalConcurrentRequests,
    3
  );
});

// ==========================================
// 9. PRIMEIRA REQUISIÇÃO
// ==========================================

test("Autoriza a primeira requisição", () => {
  const req = createRequest(USER_A);

  try {
    assertAllowed(
      executeMiddleware(req)
    );
  } finally {
    releaseAssistantRequest(req);
  }
});

// ==========================================
// 10. USUÁRIO NÃO AUTENTICADO
// ==========================================

test("Bloqueia usuário não autenticado", () => {
  const req = createRequest();

  try {
    assertBlocked(
      executeMiddleware(req),
      401
    );
  } finally {
    releaseAssistantRequest(req);
  }
});

// ==========================================
// 11. CONCORRÊNCIA INDIVIDUAL
// ==========================================

test("Bloqueia segunda requisição do mesmo usuário", () => {
  const first = createRequest(USER_A);

  const second = createRequest(USER_A);

  try {
    assertAllowed(
      executeMiddleware(first)
    );

    assertBlocked(
      executeMiddleware(second),
      429,
      "AI_REQUEST_IN_PROGRESS"
    );
  } finally {
    releaseAssistantRequest(first);

    releaseAssistantRequest(second);
  }
});

// ==========================================
// 12. USUÁRIOS DIFERENTES
// ==========================================

test("Autoriza requisições de usuários diferentes", () => {
  const first = createRequest(USER_A);

  const second = createRequest(USER_B);

  try {
    assertAllowed(
      executeMiddleware(first)
    );

    assertAllowed(
      executeMiddleware(second)
    );
  } finally {
    releaseAssistantRequest(first);

    releaseAssistantRequest(second);
  }
});

// ==========================================
// 13. CONCORRÊNCIA GLOBAL
// ==========================================

test("Autoriza três usuários simultâneos", () => {
  const requests = [
    createRequest(USER_A),
    createRequest(USER_B),
    createRequest(USER_C),
  ];

  try {
    for (const req of requests) {
      assertAllowed(
        executeMiddleware(req)
      );
    }
  } finally {
    for (const req of requests) {
      releaseAssistantRequest(req);
    }
  }
});

// ==========================================
// 14. BLOQUEIO GLOBAL
// ==========================================

test("Bloqueia o quarto usuário simultâneo", () => {
  const requests = [
    createRequest(USER_A),
    createRequest(USER_B),
    createRequest(USER_C),
    createRequest(USER_D),
  ];

  try {
    for (const req of requests.slice(0, 3)) {
      assertAllowed(
        executeMiddleware(req)
      );
    }

    assertBlocked(
      executeMiddleware(requests[3]),
      429,
      "AI_SERVER_BUSY"
    );
  } finally {
    for (const req of requests) {
      releaseAssistantRequest(req);
    }
  }
});

// ==========================================
// 15. RECUPERAÇÃO INDIVIDUAL
// ==========================================

test("Libera vaga individual após conclusão", () => {
  const first = createRequest(USER_A);

  const second = createRequest(USER_A);

  try {
    assertAllowed(
      executeMiddleware(first)
    );

    assertBlocked(
      executeMiddleware(second),
      429,
      "AI_REQUEST_IN_PROGRESS"
    );

    releaseAssistantRequest(first);

    assertAllowed(
      executeMiddleware(second)
    );
  } finally {
    releaseAssistantRequest(first);

    releaseAssistantRequest(second);
  }
});

// ==========================================
// 16. RECUPERAÇÃO GLOBAL
// ==========================================

test("Libera vaga global após conclusão", () => {
  const requests = [
    createRequest(USER_A),
    createRequest(USER_B),
    createRequest(USER_C),
    createRequest(USER_D),
  ];

  try {
    for (const req of requests.slice(0, 3)) {
      assertAllowed(
        executeMiddleware(req)
      );
    }

    assertBlocked(
      executeMiddleware(requests[3]),
      429,
      "AI_SERVER_BUSY"
    );

    releaseAssistantRequest(requests[0]);

    assertAllowed(
      executeMiddleware(requests[3])
    );
  } finally {
    for (const req of requests) {
      releaseAssistantRequest(req);
    }
  }
});

// ==========================================
// 17. REGISTRO DUPLICADO
// ==========================================

test("Impede registro duplicado da mesma requisição", () => {
  const req = createRequest(USER_A);

  const second = createRequest(USER_A);

  try {
    assertAllowed(
      executeMiddleware(req)
    );

    assertBlocked(
      executeMiddleware(req),
      500
    );

    releaseAssistantRequest(req);

    assertAllowed(
      executeMiddleware(second)
    );
  } finally {
    releaseAssistantRequest(req);

    releaseAssistantRequest(second);
  }
});

// ==========================================
// 18. LIBERAÇÃO DUPLICADA
// ==========================================

test("Liberação duplicada não libera outra reserva", () => {
  const first = createRequest(USER_A);

  const second = createRequest(USER_A);

  const third = createRequest(USER_A);

  try {
    assertAllowed(
      executeMiddleware(first)
    );

    releaseAssistantRequest(first);

    assertAllowed(
      executeMiddleware(second)
    );

    // Não deve afetar a segunda reserva.
    releaseAssistantRequest(first);

    assertBlocked(
      executeMiddleware(third),
      429,
      "AI_REQUEST_IN_PROGRESS"
    );
  } finally {
    releaseAssistantRequest(first);

    releaseAssistantRequest(second);

    releaseAssistantRequest(third);
  }
});

// ==========================================
// 19. LIBERAÇÃO DE REQUISIÇÃO BLOQUEADA
// ==========================================

test("Requisição bloqueada não libera vaga global", () => {
  const requests = [
    createRequest(USER_A),
    createRequest(USER_B),
    createRequest(USER_C),
    createRequest(USER_D),
  ];

  try {
    for (const req of requests.slice(0, 3)) {
      assertAllowed(
        executeMiddleware(req)
      );
    }

    assertBlocked(
      executeMiddleware(requests[3]),
      429,
      "AI_SERVER_BUSY"
    );

    releaseAssistantRequest(requests[3]);

    assertBlocked(
      executeMiddleware(requests[3]),
      429,
      "AI_SERVER_BUSY"
    );
  } finally {
    for (const req of requests) {
      releaseAssistantRequest(req);
    }
  }
});

// ==========================================
// 20. RESERVA ORIGINAL DO USUÁRIO
// ==========================================

test("Liberação utiliza o usuário original da reserva", () => {
  const first = createRequest(USER_A);

  const second = createRequest(USER_A);

  try {
    assertAllowed(
      executeMiddleware(first)
    );

    // Simula alteração posterior da requisição.
    first.userId = USER_B;

    releaseAssistantRequest(first);

    assertAllowed(
      executeMiddleware(second)
    );
  } finally {
    releaseAssistantRequest(first);

    releaseAssistantRequest(second);
  }
});

// ==========================================
// 21. INTEGRAR COM PROVEDOR SIMULADO
// ==========================================

function createProviderRequest(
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

      currentQuestion:
        "Pergunta fictícia de teste.",
    }),

    systemInstruction:
      "Forneça orientações educativas.",

    signal,
  };
}

// ==========================================
// 22. LIBERAÇÃO APÓS FALHA
// ==========================================

test("Recupera vaga após falha do provedor", async () => {
  const first = createRequest(USER_A);

  const second = createRequest(USER_A);

  const provider =
    createMockAssistantProvider({
      scenario: "unavailable",
      delayMs: 0,
    });

  try {
    assertAllowed(
      executeMiddleware(first)
    );

    async function processRequest() {
      try {
        await provider.generate(
          createProviderRequest()
        );
      } finally {
        releaseAssistantRequest(first);
      }
    }

    await assert.rejects(
      processRequest(),
      { status: 503 }
    );

    assert.equal(
      provider.getStats().failed,
      1
    );

    assert.equal(
      provider.getStats().active,
      0
    );

    assertAllowed(
      executeMiddleware(second)
    );
  } finally {
    releaseAssistantRequest(first);

    releaseAssistantRequest(second);
  }
});

// ==========================================
// 23. LIBERAÇÃO APÓS CANCELAMENTO
// ==========================================

test("Recupera vaga após cancelamento", async () => {
  const first = createRequest(USER_A);

  const second = createRequest(USER_A);

  const controller =
    new AbortController();

  const provider =
    createMockAssistantProvider({
      scenario: "slow",
      delayMs: 10_000,
    });

  try {
    assertAllowed(
      executeMiddleware(first)
    );

    async function processRequest() {
      try {
        await provider.generate(
          createProviderRequest(
            controller.signal
          )
        );
      } finally {
        releaseAssistantRequest(first);
      }
    }

    const pending = processRequest();

    const rejected = assert.rejects(
      pending,
      { name: "AbortError" }
    );

    controller.abort();

    await rejected;

    assert.equal(
      provider.getStats().aborted,
      1
    );

    assert.equal(
      provider.getStats().active,
      0
    );

    assertAllowed(
      executeMiddleware(second)
    );
  } finally {
    controller.abort();

    releaseAssistantRequest(first);

    releaseAssistantRequest(second);
  }
});

// ==========================================
// 24. BLOQUEIO ANTES DO PROVEDOR
// ==========================================

test("Requisição bloqueada não chega ao provedor", async () => {
  const first = createRequest(USER_A);

  const second = createRequest(USER_A);

  const controller =
    new AbortController();

  const provider =
    createMockAssistantProvider({
      delayMs: 10_000,
    });

  let pending: Promise<string> | undefined;

  try {
    assertAllowed(
      executeMiddleware(first)
    );

    pending = provider.generate(
      createProviderRequest(
        controller.signal
      )
    );

    // Evita rejeição não tratada durante
    // o encerramento do teste.
    void pending.catch(() => {});

    const result = createResponse();

    assistantConcurrency(
      second,

      result.res,

      () => {
        // Este caminho não deve ser executado.
        void provider.generate(
          createProviderRequest(
            controller.signal
          )
        ).catch(() => {});
      }
    );

    assertBlocked(
      result,
      429,
      "AI_REQUEST_IN_PROGRESS"
    );

    assert.equal(
      provider.getStats().started,
      1
    );

    assert.equal(
      provider.getStats().peakActive,
      1
    );
  } finally {
    controller.abort();

    if (pending) {
      await pending.catch(() => {});
    }

    releaseAssistantRequest(first);

    releaseAssistantRequest(second);
  }
});
