
import type {
  Investment,
  InvestmentInput,
} from "../types";

import {
  authenticatedFetch,
} from "./authenticatedFetch";

// ==========================================
// 1. CONFIGURAÇÕES
// ==========================================

const MAX_PRICE = 999_999_999_999.99;

const MAX_QUANTITY = 9_999_999;

const MIN_QUANTITY = 0.00000001;

const MAX_NAME_LENGTH = 150;

const MAX_TICKER_LENGTH = 30;

const MAX_CATEGORY_LENGTH = 100;

// ==========================================
// 2. VALIDAR PREÇOS
// ==========================================

function isValidPrice(
  value: unknown
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= MAX_PRICE &&
    Number(value.toFixed(2)) === value
  );
}

// ==========================================
// 3. VALIDAR QUANTIDADES
// ==========================================

function isValidQuantity(
  value: unknown
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= MIN_QUANTITY &&
    value <= MAX_QUANTITY &&
    Number(value.toFixed(8)) === value
  );
}

// ==========================================
// 4. VALIDAR DADOS DO INVESTIMENTO
// ==========================================

function validateInvestmentInput(
  data: InvestmentInput
): InvestmentInput {
  if (
    typeof data.name !== "string" ||
    !data.name.trim() ||
    data.name.trim().length >
      MAX_NAME_LENGTH
  ) {
    throw new Error(
      "Informe um nome válido para o investimento."
    );
  }

  if (
    typeof data.ticker !== "string" ||
    data.ticker.trim().toUpperCase().length >
      MAX_TICKER_LENGTH
  ) {
    throw new Error(
      "Informe um código de ativo válido."
    );
  }

  if (
    typeof data.category !== "string" ||
    !data.category.trim() ||
    data.category.trim().length >
      MAX_CATEGORY_LENGTH
  ) {
    throw new Error(
      "Informe uma categoria válida."
    );
  }

  if (!isValidQuantity(data.quantity)) {
    throw new Error(
      "Informe uma quantidade positiva válida, com até oito casas decimais."
    );
  }

  if (!isValidPrice(data.averagePrice)) {
    throw new Error(
      "Informe um preço médio válido, com até duas casas decimais."
    );
  }

  if (!isValidPrice(data.currentPrice)) {
    throw new Error(
      "Informe um preço atual válido, com até duas casas decimais."
    );
  }

  return {
    name: data.name.trim(),

    ticker: data.ticker
      .trim()
      .toUpperCase(),

    category: data.category,

    quantity: data.quantity,

    averagePrice: data.averagePrice,

    currentPrice: data.currentPrice,
  };
}

// ==========================================
// 5. VALIDAR RESPOSTA DO INVESTIMENTO
// ==========================================

function validateInvestment(
  value: unknown
): Investment {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error(
      "O servidor retornou um investimento inválido."
    );
  }

  const investment =
    value as Record<string, unknown>;

  if (
    typeof investment.id !== "string" ||
    !investment.id.trim() ||

    typeof investment.name !== "string" ||
    !investment.name.trim() ||
    investment.name.length >
      MAX_NAME_LENGTH ||

    typeof investment.ticker !== "string" ||
    investment.ticker.length >
      MAX_TICKER_LENGTH ||

    typeof investment.category !== "string" ||
    !investment.category.trim() ||
    investment.category.length >
      MAX_CATEGORY_LENGTH ||

    !isValidQuantity(investment.quantity) ||

    !isValidPrice(investment.averagePrice) ||

    !isValidPrice(investment.currentPrice) ||

    typeof investment.createdAt !== "string" ||
    !Number.isFinite(
      Date.parse(investment.createdAt)
    )
  ) {
    throw new Error(
      "O servidor retornou dados de investimento inválidos."
    );
  }

  return value as Investment;
}

// ==========================================
// 6. COMUNICAÇÃO COM A API
// ==========================================

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await authenticatedFetch(
    `/investments${endpoint}`,
    options
  );

  // ========================================
  // 7. TRATAR ERROS DA API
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
        : "Não foi possível acessar os investimentos.";

    throw new Error(message);
  }

  // ========================================
  // 8. RESPOSTAS SEM CONTEÚDO
  // ========================================

  if (response.status === 204) {
    return undefined as T;
  }

  // ========================================
  // 9. PROCESSAR RESPOSTA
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
// 10. SERVIÇO DE INVESTIMENTOS
// ==========================================

export const investmentService = {
  // Listar investimentos

  async list(): Promise<Investment[]> {
    const result =
      await request<unknown>("");

    if (!Array.isArray(result)) {
      throw new Error(
        "O servidor retornou uma lista de investimentos inválida."
      );
    }

    return result.map(validateInvestment);
  },

  // Criar investimento

  async create(
    data: InvestmentInput
  ): Promise<Investment> {
    const validatedData =
      validateInvestmentInput(data);

    const result = await request<unknown>(
      "",
      {
        method: "POST",
        body: JSON.stringify(validatedData),
      }
    );

    return validateInvestment(result);
  },

  // Atualizar investimento

  async update(
    id: string,
    data: InvestmentInput
  ): Promise<Investment> {
    const validatedData =
      validateInvestmentInput(data);

    const result = await request<unknown>(
      `/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(validatedData),
      }
    );

    return validateInvestment(result);
  },

  // Excluir investimento

  async delete(id: string): Promise<void> {
    await request<void>(
      `/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      }
    );
  },
};
