
import type {
  FinancialGoal,
  GoalInput,
} from "../types";

import {
  authenticatedFetch,
} from "./authenticatedFetch";

// ==========================================
// 1. CONFIGURAÇÕES
// ==========================================

const MAX_AMOUNT = 999_999_999_999.99;

// ==========================================
// 2. VALIDAR RESPOSTA DE META FINANCEIRA
// ==========================================

function validateGoal(
  value: unknown
): FinancialGoal {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error(
      "O servidor retornou uma meta financeira inválida."
    );
  }

  const goal = value as Record<string, unknown>;

  if (
    typeof goal.id !== "string" ||
    !goal.id.trim() ||

    typeof goal.name !== "string" ||
    !goal.name.trim() ||

    typeof goal.targetAmount !== "number" ||
    !Number.isFinite(goal.targetAmount) ||
    goal.targetAmount <= 0 ||

    typeof goal.currentAmount !== "number" ||
    !Number.isFinite(goal.currentAmount) ||
    goal.currentAmount < 0 ||

    typeof goal.deadline !== "string" ||

    typeof goal.createdAt !== "string" ||
    !Number.isFinite(
      Date.parse(goal.createdAt)
    )
  ) {
    throw new Error(
      "O servidor retornou dados de meta financeira inválidos."
    );
  }

  return value as FinancialGoal;
}

// ==========================================
// 3. COMUNICAÇÃO COM A API
// ==========================================

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await authenticatedFetch(
    `/goals${endpoint}`,
    options
  );

  // ========================================
  // 4. TRATAR ERROS DA API
  // ========================================

  if (!response.ok) {
    const result: unknown = await response
      .json()
      .catch(() => null);

    const message =
      result &&
      typeof result === "object" &&
      "message" in result &&
      typeof result.message === "string"
        ? result.message
        : "Não foi possível concluir a operação.";

    throw new Error(message);
  }

  // ========================================
  // 5. RESPOSTAS SEM CONTEÚDO
  // ========================================

  if (response.status === 204) {
    return undefined as T;
  }

  // ========================================
  // 6. PROCESSAR RESPOSTA
  // ========================================

  try {
    return (await response.json()) as T;
  } catch {
    throw new Error(
      "O servidor retornou uma resposta inválida."
    );
  }
}

// ==========================================
// 7. SERVIÇO DE METAS FINANCEIRAS
// ==========================================

export const goalService = {
  // Listar metas financeiras

  async list(): Promise<FinancialGoal[]> {
    const result = await request<unknown>("");

    if (!Array.isArray(result)) {
      throw new Error(
        "O servidor retornou uma lista de metas inválida."
      );
    }

    return result.map(validateGoal);
  },

  // Criar meta financeira

  async create(
    data: GoalInput
  ): Promise<FinancialGoal> {
    const result = await request<unknown>(
      "",
      {
        method: "POST",
        body: JSON.stringify(data),
      }
    );

    return validateGoal(result);
  },

  // Atualizar meta financeira

  async update(
    id: string,
    data: GoalInput
  ): Promise<FinancialGoal> {
    const result = await request<unknown>(
      `/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      }
    );

    return validateGoal(result);
  },

  // Excluir meta financeira

  async delete(id: string): Promise<void> {
    await request<void>(
      `/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      }
    );
  },

  // Adicionar contribuição financeira

  async contribute(
    id: string,
    amount: number
  ): Promise<FinancialGoal> {
    if (
      typeof amount !== "number" ||
      !Number.isFinite(amount) ||
      amount < 0.01 ||
      amount > MAX_AMOUNT ||
      Number(amount.toFixed(2)) !== amount
    ) {
      throw new Error(
        "Informe um valor de contribuição válido, com até duas casas decimais."
      );
    }

    const result = await request<unknown>(
      `/${encodeURIComponent(id)}/contribute`,
      {
        method: "POST",
        body: JSON.stringify({ amount }),
      }
    );

    return validateGoal(result);
  },
};
