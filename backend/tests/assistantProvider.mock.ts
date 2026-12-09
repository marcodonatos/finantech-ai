
import { setTimeout as delay } from "node:timers/promises";

import type {
  AssistantProvider,
  AssistantProviderRequest,
} from "../src/services/assistantProvider";

// ==========================================
// 1. CENÁRIOS DISPONÍVEIS
// ==========================================

export type MockScenario =
  | "success"
  | "slow"
  | "timeout"
  | "unavailable"
  | "rate-limit"
  | "unauthorized"
  | "forbidden"
  | "model-not-found"
  | "provider-timeout"
  | "empty"
  | "unexpected-error";

// ==========================================
// 2. CONFIGURAÇÕES DO MOCK
// ==========================================

export interface MockProviderOptions {
  scenario?: MockScenario;

  delayMs?: number;

  reply?: string;

  configured?: boolean;

  inspectRequest?: (
    request: AssistantProviderRequest
  ) => void;

  // Sincronização exclusiva dos testes.
  // Permite aguardar uma operação externa
  // antes de retornar a resposta simulada.

  beforeReply?: (
    request: AssistantProviderRequest
  ) => void | Promise<void>;
}

// ==========================================
// 3. ESTATÍSTICAS
// ==========================================

export interface MockProviderStats {
  readonly started: number;

  readonly completed: number;

  readonly failed: number;

  readonly aborted: number;

  readonly active: number;

  readonly peakActive: number;
}

// ==========================================
// 4. CONTRATO DO PROVEDOR SIMULADO
// ==========================================

export interface MockAssistantProvider
  extends AssistantProvider {
  getStats(): MockProviderStats;
}

// ==========================================
// 5. ERRO SIMULADO DO PROVEDOR
// ==========================================

class MockProviderError extends Error {
  constructor(
    public readonly status: number
  ) {
    super("Falha simulada do provedor de IA.");

    this.name = "MockProviderError";
  }
}

// ==========================================
// 6. TEMPO PADRÃO DOS CENÁRIOS
// ==========================================

function getDefaultDelay(
  scenario: MockScenario
): number {
  switch (scenario) {
    case "slow":
      return 10_000;

    case "timeout":
      return 35_000;

    default:
      return 1_000;
  }
}

// ==========================================
// 7. SINCRONIZAÇÃO COM CANCELAMENTO
// ==========================================

async function waitWithAbort(
  operation: () => void | Promise<void>,
  signal: AbortSignal
): Promise<void> {
  signal.throwIfAborted();

  await new Promise<void>(
    (resolve, reject) => {
      const onAbort = () => {
        reject(
          signal.reason ??
            new DOMException(
              "Operacao cancelada.",
              "AbortError"
            )
        );
      };

      signal.addEventListener(
        "abort",
        onAbort,
        { once: true }
      );

      if (signal.aborted) {
        signal.removeEventListener(
          "abort",
          onAbort
        );

        onAbort();

        return;
      }

      void Promise.resolve()
        .then(() => {
          signal.throwIfAborted();

          return operation();
        })
        .then(
          () => {
            signal.removeEventListener(
              "abort",
              onAbort
            );

            resolve();
          },

          (error: unknown) => {
            signal.removeEventListener(
              "abort",
              onAbort
            );

            reject(error);
          }
        );
    }
  );

  signal.throwIfAborted();
}

// ==========================================
// 8. CRIAR PROVEDOR SIMULADO
// ==========================================

export function createMockAssistantProvider(
  options: MockProviderOptions = {}
): MockAssistantProvider {
  if (process.env.NODE_ENV !== "test") {
    throw new Error(
      "O provedor simulado somente pode ser " +
      "utilizado no ambiente de testes."
    );
  }

  const scenario =
    options.scenario ?? "success";

  const delayMs =
    options.delayMs ??
    getDefaultDelay(scenario);

  const reply =
    options.reply ??
    "Resposta simulada do FinanTech AI.";

  const configured =
    options.configured ?? true;

  const inspectRequest =
    options.inspectRequest;

  const beforeReply =
    options.beforeReply;

  if (
    !Number.isSafeInteger(delayMs) ||
    delayMs < 0 ||
    delayMs > 60_000
  ) {
    throw new Error(
      "Tempo de simulação inválido."
    );
  }

  let started = 0;

  let completed = 0;

  let failed = 0;

  let aborted = 0;

  let active = 0;

  let peakActive = 0;

  // ========================================
  // 9. IMPLEMENTAÇÃO DO PROVEDOR
  // ========================================

  const provider: MockAssistantProvider = {
    isConfigured(): boolean {
      return configured;
    },

    getStats(): MockProviderStats {
      return Object.freeze({
        started,
        completed,
        failed,
        aborted,
        active,
        peakActive,
      });
    },

    async generate(
      request: AssistantProviderRequest
    ): Promise<string> {
      started += 1;

      active += 1;

      peakActive = Math.max(
        peakActive,
        active
      );

      try {
        request.signal.throwIfAborted();

        if (!configured) {
          throw new MockProviderError(503);
        }

        // Permite inspecionar o contexto
        // exclusivamente durante os testes.

        inspectRequest?.(request);

        await delay(
          delayMs,
          undefined,
          {
            signal: request.signal,
          }
        );

        request.signal.throwIfAborted();

        // ==================================
        // SINCRONIZAÇÃO CONTROLADA
        // ==================================

        if (beforeReply) {
          await waitWithAbort(
            () => beforeReply(request),
            request.signal
          );
        }

        request.signal.throwIfAborted();

        // ==================================
        // RESULTADO SIMULADO
        // ==================================

        let result: string;

        switch (scenario) {
          case "success":
          case "slow":
          case "timeout":
            result = reply;
            break;

          case "empty":
            result = "";
            break;

          case "unavailable":
            throw new MockProviderError(503);

          case "rate-limit":
            throw new MockProviderError(429);

          case "unauthorized":
            throw new MockProviderError(401);

          case "forbidden":
            throw new MockProviderError(403);

          case "model-not-found":
            throw new MockProviderError(404);

          case "provider-timeout":
            throw new MockProviderError(504);

          case "unexpected-error":
            throw new Error(
              "Erro inesperado simulado."
            );

          default:
            throw new Error(
              "Cenário de simulação inválido."
            );
        }

        completed += 1;

        return result.trim();
      } catch (error) {
        if (request.signal.aborted) {
          aborted += 1;
        } else {
          failed += 1;
        }

        throw error;
      } finally {
        active -= 1;
      }
    },
  };

  return Object.freeze(provider);
}
