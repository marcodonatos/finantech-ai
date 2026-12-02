
import type {
  FinancialGoal,
  GoalInput,
} from "../types";

import { API_BASE_URL } from "../config/api";

// ==========================================
// 1. CONFIGURAÇÕES
// ==========================================

const TOKEN_KEY = "finantech-auth-token";

// ==========================================
// 2. AUTENTICAÇÃO
// ==========================================

function getToken(): string {
  const token = sessionStorage.getItem(TOKEN_KEY);

  if (!token) {
    throw new Error(
      "Sessão não encontrada. Faça login novamente."
    );
  }

  return token;
}

// ==========================================
// 3. COMUNICAÇÃO COM A API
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
      `${API_BASE_URL}/goals${endpoint}`,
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
    const error = await response
      .json()
      .catch(() => null);

    throw new Error(
      typeof error?.message === "string"
        ? error.message
        : "Não foi possível concluir a operação."
    );
  }

  if (response.status === 204) {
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
// 4. SERVIÇO DE METAS FINANCEIRAS
// ==========================================

export const goalService = {
  list(): Promise<FinancialGoal[]> {
    return request<FinancialGoal[]>("");
  },

  create(data: GoalInput): Promise<FinancialGoal> {
    return request<FinancialGoal>("", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  update(
    id: string,
    data: GoalInput
  ): Promise<FinancialGoal> {
    return request<FinancialGoal>(
      `/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      }
    );
  },

  delete(id: string): Promise<void> {
    return request<void>(
      `/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      }
    );
  },

  contribute(
    id: string,
    amount: number
  ): Promise<FinancialGoal> {
    return request<FinancialGoal>(
      `/${encodeURIComponent(id)}/contribute`,
      {
        method: "POST",
        body: JSON.stringify({ amount }),
      }
    );
  },
};
