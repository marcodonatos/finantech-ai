
import type {
  Investment,
  InvestmentInput,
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
      `${API_BASE_URL}/investments${endpoint}`,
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
        : "Não foi possível acessar os investimentos."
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
// 4. SERVIÇO DE INVESTIMENTOS
// ==========================================

export const investmentService = {
  list(): Promise<Investment[]> {
    return request<Investment[]>("");
  },

  create(
    data: InvestmentInput
  ): Promise<Investment> {
    return request<Investment>("", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  update(
    id: string,
    data: InvestmentInput
  ): Promise<Investment> {
    return request<Investment>(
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
};
