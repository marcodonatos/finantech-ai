
import type { Transaction } from "../types";

import {
  authenticatedFetch,
} from "./authenticatedFetch";

// ==========================================
// 1. CONFIGURAÇÕES E TIPAGENS
// ==========================================

type TransactionInput = Omit<Transaction, "id">;

interface ApiTransaction {
  id: string;
  description: string;
  category: string;
  amount: number | string;
  type: "income" | "expense";
  date: string;
}

// ==========================================
// 2. NORMALIZAÇÃO DAS MOVIMENTAÇÕES
// ==========================================

function normalizeTransaction(
  transaction: ApiTransaction
): Transaction {
  if (
    !transaction ||
    typeof transaction !== "object" ||
    typeof transaction.id !== "string" ||
    !transaction.id.trim() ||
    typeof transaction.description !== "string" ||
    typeof transaction.category !== "string" ||
    typeof transaction.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}/.test(
      transaction.date
    ) ||
    (
      transaction.type !== "income" &&
      transaction.type !== "expense"
    )
  ) {
    throw new Error(
      "O servidor retornou uma movimentação inválida."
    );
  }

  if (
    typeof transaction.amount !== "number" &&
    typeof transaction.amount !== "string"
  ) {
    throw new Error(
      "O servidor retornou um valor financeiro inválido."
    );
  }

  const amount = Number(transaction.amount);

  if (
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    throw new Error(
      "O servidor retornou um valor financeiro inválido."
    );
  }

  return {
    id: transaction.id,
    description: transaction.description,
    category: transaction.category,
    amount,
    type: transaction.type,
    date: transaction.date.slice(0, 10),
  };
}

// ==========================================
// 3. COMUNICAÇÃO COM A API
// ==========================================

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await authenticatedFetch(
    `/transactions${endpoint}`,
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
        : `Não foi possível concluir a operação. Erro HTTP ${response.status}.`;

    throw new Error(message);
  }

  // ========================================
  // 5. TRATAR RESPOSTAS SEM CONTEÚDO
  // ========================================

  if (
    response.status === 204 ||
    options.method === "DELETE"
  ) {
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
// 7. SERVIÇO DE MOVIMENTAÇÕES
// ==========================================

export const transactionService = {
  // Listar movimentações

  async list(): Promise<Transaction[]> {
    const result =
      await request<ApiTransaction[]>("");

    if (!Array.isArray(result)) {
      throw new Error(
        "O servidor retornou uma lista de movimentações inválida."
      );
    }

    return result.map(normalizeTransaction);
  },

  // Criar movimentação

  async create(
    data: TransactionInput
  ): Promise<Transaction> {
    const result =
      await request<ApiTransaction>(
        "",
        {
          method: "POST",
          body: JSON.stringify(data),
        }
      );

    return normalizeTransaction(result);
  },

  // Atualizar movimentação

  async update(
    transaction: Transaction
  ): Promise<Transaction> {
    const { id, ...data } = transaction;

    const result =
      await request<ApiTransaction>(
        `/${encodeURIComponent(id)}`,
        {
          method: "PUT",
          body: JSON.stringify(data),
        }
      );

    return normalizeTransaction(result);
  },

  // Excluir movimentação

  async remove(id: string): Promise<void> {
    await request<void>(
      `/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      }
    );
  },
};
