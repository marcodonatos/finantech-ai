
import type { Transaction } from "../types";

import { API_BASE_URL } from "../config/api";

// ==========================================
// 1. CONFIGURAÇÕES E TIPAGENS
// ==========================================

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

// ==========================================
// 2. AUTENTICAÇÃO
// ==========================================

function getToken(): string {
  const token = sessionStorage.getItem(TOKEN_KEY);

  if (!token) {
    throw new Error(
      "Sua sessão expirou. Faça login novamente."
    );
  }

  return token;
}

// ==========================================
// 3. NORMALIZAÇÃO DAS MOVIMENTAÇÕES
// ==========================================

function normalizeTransaction(
  transaction: ApiTransaction
): Transaction {
  const amount = Number(transaction.amount);

  if (!Number.isFinite(amount)) {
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
// 4. COMUNICAÇÃO COM A API
// ==========================================

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();

  const headers = new Headers(options.headers);

  headers.set(
    "Authorization",
    `Bearer ${token}`
  );

  if (options.body) {
    headers.set(
      "Content-Type",
      "application/json"
    );
  }

  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}/transactions${endpoint}`,
      {
        ...options,
        headers,
        cache: "no-store",
      }
    );
  } catch {
    throw new Error(
      "Não foi possível conectar ao servidor. Tente novamente."
    );
  }

  if (response.status === 401) {
    throw new Error(
      "Sua sessão expirou. Faça login novamente."
    );
  }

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

  if (response.status === 204) {
    return undefined as T;
  }

  if (options.method === "DELETE") {
    return undefined as T;
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new Error(
      "O servidor retornou uma resposta inválida."
    );
  }
}

// ==========================================
// 5. SERVIÇO DE MOVIMENTAÇÕES
// ==========================================

export const transactionService = {
  async list(): Promise<Transaction[]> {
    const result =
      await request<ApiTransaction[]>("");

    return result.map(normalizeTransaction);
  },

  async create(
    data: TransactionInput
  ): Promise<Transaction> {
    const result = await request<ApiTransaction>(
      "",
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
      `/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      }
    );

    return normalizeTransaction(result);
  },

  async remove(id: string): Promise<void> {
    await request<void>(
      `/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      }
    );
  },
};
