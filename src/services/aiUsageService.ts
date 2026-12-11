import { authenticatedFetch } from "./authenticatedFetch";

import {
  getSessionSnapshot,
  isCurrentSession,
} from "../utils/authSession";

import type {
  AIUsageCounter,
  AIUsageResponse,
} from "../types/aiUsage";

// ==========================================
// 1. VALIDAR CONTADORES
// ==========================================

function isUsageCounter(
  value: unknown
): value is AIUsageCounter {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  const counter = value as Record<string, unknown>;

  const { used, limit, remaining } = counter;

  return (
    typeof used === "number" &&
    Number.isSafeInteger(used) &&
    used >= 0 &&

    typeof limit === "number" &&
    Number.isSafeInteger(limit) &&
    limit > 0 &&

    typeof remaining === "number" &&
    Number.isSafeInteger(remaining) &&
    remaining === Math.max(0, limit - used)
  );
}

// ==========================================
// 2. VALIDAR RESPOSTA DA API
// ==========================================

function isAIUsageResponse(
  value: unknown
): value is AIUsageResponse {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  const data = value as Record<string, unknown>;

  return (
    (
      data.plan === "FREE" ||
      data.plan === "PREMIUM"
    ) &&

    data.timezone === "America/Sao_Paulo" &&

    typeof data.assistantEnabled === "boolean" &&

    isUsageCounter(data.daily) &&
    isUsageCounter(data.monthly)
  );
}

// ==========================================
// 3. CONSULTAR CONSUMO
// ==========================================

export async function getAIUsage(
  signal?: AbortSignal
): Promise<AIUsageResponse> {
  const session = getSessionSnapshot();

  if (!session) {
    throw new Error(
      "Sua sessão expirou. Faça login novamente."
    );
  }

  const response = await authenticatedFetch(
    "/assistant/usage",
    {
      method: "GET",
      signal,
    }
  );

  if (
    !isCurrentSession(session) ||
    signal?.aborted
  ) {
    void response.body?.cancel()
      .catch(() => undefined);

    throw new Error(
      "Consulta de consumo interrompida."
    );
  }

  if (!response.ok) {
    void response.body?.cancel()
      .catch(() => undefined);

    throw new Error(
      "Não foi possível consultar seu consumo de IA."
    );
  }

  const data: unknown = await response.json();

  if (
    !isCurrentSession(session) ||
    signal?.aborted
  ) {
    throw new Error(
      "Consulta de consumo interrompida."
    );
  }

  if (!isAIUsageResponse(data)) {
    throw new Error(
      "O servidor retornou informações de consumo inválidas."
    );
  }

  return data;
}