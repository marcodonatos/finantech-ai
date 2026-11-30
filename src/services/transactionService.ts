
import type { Transaction } from "../types";

const API_URL =
  import.meta.env.VITE_API_URL ?? "http://localhost:3001";

const TOKEN_KEY = "finantech-auth-token";

type TransactionInput = Omit<Transaction, "id">;

interface ApiTransaction {
  id: string;
  description: string;
  category: string;
  amount: number | string;
  type: "income" | "expense";
  date: string;
}

function normalizeTransaction(
  transaction: ApiTransaction
): Transaction {
  return {
    id: transaction.id,
    description: transaction.description,
    category: transaction.category,
    amount: Number(transaction.amount),
    type: transaction.type,
    date: transaction.date.slice(0, 10),
  };
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = sessionStorage.getItem(TOKEN_KEY);

  if (!token) {
    throw new Error("Sessão expirada. Faça login novamente.");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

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
        : `Erro HTTP ${response.status}`;

    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export const transactionService = {
  async list(): Promise<Transaction[]> {
    const result = await request<ApiTransaction[]>(
      "/api/transactions"
    );

    return result.map(normalizeTransaction);
  },

  async create(data: TransactionInput): Promise<Transaction> {
    const result = await request<ApiTransaction>(
      "/api/transactions",
      {
        method: "POST",
        body: JSON.stringify(data),
      }
    );

    return normalizeTransaction(result);
  },

  async update(
    transaction: Transaction
  ): Promise<Transaction> {
    const { id, ...data } = transaction;

    const result = await request<ApiTransaction>(
      `/api/transactions/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      }
    );

    return normalizeTransaction(result);
  },

  async remove(id: string): Promise<void> {
    const token = sessionStorage.getItem(TOKEN_KEY);

    if (!token) {
      throw new Error("Sessão expirada.");
    }

    const response = await fetch(
      `${API_URL}/api/transactions/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error(
        "Não foi possível excluir a movimentação."
      );
    }
  },
};
