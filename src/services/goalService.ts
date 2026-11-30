
import type {
  FinancialGoal,
  GoalInput,
} from "../types";

const API_URL =
  import.meta.env.VITE_API_URL ??
  "http://localhost:3001";

const TOKEN_KEY = "finantech-auth-token";

interface ApiError {
  message?: string;
}

function getToken(): string {
  const token = sessionStorage.getItem(TOKEN_KEY);

  if (!token) {
    throw new Error(
      "Sessão não encontrada. Faça login novamente."
    );
  }

  return token;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(
    `${API_URL}/api/goals${endpoint}`,
    {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
        ...options.headers,
      },
    }
  );

  if (!response.ok) {
    const error = (await response.json().catch(
      () => ({})
    )) as ApiError;

    throw new Error(
      error.message ??
        "Não foi possível concluir a operação."
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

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
    return request<FinancialGoal>(`/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  delete(id: string): Promise<void> {
    return request<void>(`/${id}`, {
      method: "DELETE",
    });
  },

  contribute(
    id: string,
    amount: number
  ): Promise<FinancialGoal> {
    return request<FinancialGoal>(
      `/${id}/contribute`,
      {
        method: "POST",
        body: JSON.stringify({ amount }),
      }
    );
  },
};
