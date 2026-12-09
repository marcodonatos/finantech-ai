
import type { Budget } from "../hooks/useBudgets";

import {
  authenticatedFetch,
} from "./authenticatedFetch";

// ==========================================
// 1. CONFIGURAÇÕES E TIPAGENS
// ==========================================

const MAX_AMOUNT = 999_999_999_999.99;

const MAX_CATEGORY_LENGTH = 100;

const MONTH_PATTERN =
  /^[1-9]\d{3}-(0[1-9]|1[0-2])$/;

export interface BudgetInput {
  category: string;
  limit: number;
  month: string;
}

// ==========================================
// 2. VALIDAR VALOR FINANCEIRO
// ==========================================

function isValidLimit(
  value: unknown
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0.01 &&
    value <= MAX_AMOUNT &&
    Number(value.toFixed(2)) === value
  );
}

// ==========================================
// 3. VALIDAR DADOS DO ORÇAMENTO
// ==========================================

function validateBudgetInput(
  data: BudgetInput
): BudgetInput {
  if (
    typeof data.category !== "string" ||
    !data.category.trim() ||
    data.category.trim().length >
      MAX_CATEGORY_LENGTH
  ) {
    throw new Error(
      "Informe uma categoria válida para o orçamento."
    );
  }

  if (!isValidLimit(data.limit)) {
    throw new Error(
      "Informe um limite financeiro válido, com até duas casas decimais."
    );
  }

  if (
    typeof data.month !== "string" ||
    !MONTH_PATTERN.test(data.month)
  ) {
    throw new Error(
      "Informe um mês de referência válido."
    );
  }

  return {
    category: data.category.trim(),
    limit: data.limit,
    month: data.month,
  };
}

// ==========================================
// 4. VALIDAR RESPOSTA DO ORÇAMENTO
// ==========================================

function normalizeBudget(
  value: unknown
): Budget {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error(
      "O servidor retornou um orçamento inválido."
    );
  }

  const budget =
    value as Record<string, unknown>;

  if (
    typeof budget.id !== "string" ||
    !budget.id.trim() ||

    typeof budget.category !== "string" ||
    !budget.category.trim() ||
    budget.category.length >
      MAX_CATEGORY_LENGTH ||

    typeof budget.month !== "string" ||
    !MONTH_PATTERN.test(budget.month)
  ) {
    throw new Error(
      "O servidor retornou dados de orçamento inválidos."
    );
  }

  if (
    typeof budget.limit !== "number" &&
    typeof budget.limit !== "string"
  ) {
    throw new Error(
      "O servidor retornou um limite financeiro inválido."
    );
  }

  if (
    typeof budget.limit === "string" &&
    !/^\d+(\.\d{1,2})?$/.test(
      budget.limit
    )
  ) {
    throw new Error(
      "O servidor retornou um limite financeiro inválido."
    );
  }

  const limit = Number(budget.limit);

  if (!isValidLimit(limit)) {
    throw new Error(
      "O servidor retornou um limite financeiro inválido."
    );
  }

  return {
    ...budget,
    id: budget.id,
    category: budget.category,
    limit,
    month: budget.month,
  } as Budget;
}

// ==========================================
// 5. COMUNICAÇÃO COM A API
// ==========================================

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await authenticatedFetch(
    `/budgets${endpoint}`,
    options
  );

  // ========================================
  // 6. TRATAR ERROS DA API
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
        : "Não foi possível acessar os orçamentos financeiros.";

    throw new Error(message);
  }

  // ========================================
  // 7. RESPOSTAS SEM CONTEÚDO
  // ========================================

  if (
    response.status === 204 ||
    options.method === "DELETE"
  ) {
    return undefined as T;
  }

  // ========================================
  // 8. PROCESSAR RESPOSTA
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
// 9. SERVIÇO DE ORÇAMENTOS FINANCEIROS
// ==========================================

export const budgetService = {
  // Listar orçamentos

  async list(): Promise<Budget[]> {
    const result = await request<unknown>("");

    if (!Array.isArray(result)) {
      throw new Error(
        "O servidor retornou uma lista de orçamentos inválida."
      );
    }

    return result.map(normalizeBudget);
  },

  // Criar ou atualizar orçamento

  async save(
    data: BudgetInput
  ): Promise<Budget> {
    const validatedData =
      validateBudgetInput(data);

    const result = await request<unknown>(
      "",
      {
        method: "POST",
        body: JSON.stringify(validatedData),
      }
    );

    return normalizeBudget(result);
  },

  // Excluir orçamento

  async delete(id: string): Promise<void> {
    await request<void>(
      `/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      }
    );
  },
};
