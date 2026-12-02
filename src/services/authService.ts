
import { API_BASE_URL } from "../config/api";

// ==========================================
// 1. TIPAGENS DE AUTENTICAÇÃO
// ==========================================

export interface AuthUser {
  id: string;
  name: string;
  email: string;

  termsAccepted: boolean;
  termsAcceptedAt: string | null;
  termsAcceptedVersion: string | null;
}

export interface TermsAcceptance {
  termsAccepted: boolean;
  termsAcceptedVersion: string;
}

export interface TermsVersionResponse {
  currentVersion: string;
}

interface AuthResponse {
  user: AuthUser;
  token: string;
}

// ==========================================
// 2. COMUNICAÇÃO COM A API
// ==========================================

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);

  if (options.body) {
    headers.set(
      "Content-Type",
      "application/json"
    );
  }

  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}/auth${endpoint}`,
      {
        ...options,
        headers,
        cache: "no-store",
      }
    );
  } catch {
    throw new Error(
      "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente."
    );
  }

  const data = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    if (
      response.status === 401 &&
      endpoint === "/me"
    ) {
      throw new Error(
        "Sua sessão expirou. Faça login novamente."
      );
    }

    if (response.status === 429) {
      throw new Error(
        "Muitas tentativas. Aguarde alguns minutos e tente novamente."
      );
    }

    if (
      data?.code === "TERMS_ACCEPTANCE_REQUIRED"
    ) {
      throw new Error(
        "Você precisa aceitar a versão vigente dos Termos de Uso. Consulte os termos e tente novamente."
      );
    }

    throw new Error(
      typeof data?.message === "string"
        ? data.message
        : "Não foi possível concluir a operação."
    );
  }

  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    throw new Error(
      "O servidor retornou uma resposta inválida."
    );
  }

  return data as T;
}

// ==========================================
// 3. VALIDAÇÃO DO USUÁRIO
// ==========================================

function isValidUser(
  user: unknown
): user is AuthUser {
  if (
    typeof user !== "object" ||
    user === null
  ) {
    return false;
  }

  return (
    "id" in user &&
    typeof user.id === "string" &&
    user.id.length > 0 &&

    "name" in user &&
    typeof user.name === "string" &&

    "email" in user &&
    typeof user.email === "string" &&

    "termsAccepted" in user &&
    typeof user.termsAccepted === "boolean" &&

    "termsAcceptedAt" in user &&
    (
      user.termsAcceptedAt === null ||
      (
        typeof user.termsAcceptedAt === "string" &&
        Number.isFinite(
          Date.parse(user.termsAcceptedAt)
        )
      )
    ) &&

    "termsAcceptedVersion" in user &&
    (
      user.termsAcceptedVersion === null ||
      (
        typeof user.termsAcceptedVersion === "string" &&
        user.termsAcceptedVersion.trim().length > 0
      )
    )
  );
}

function validateAuthResponse(
  data: AuthResponse
): AuthResponse {
  if (
    !isValidUser(data.user) ||
    typeof data.token !== "string" ||
    data.token.trim().length === 0
  ) {
    throw new Error(
      "O servidor retornou dados de autenticação inválidos."
    );
  }

  return data;
}

// ==========================================
// 4. SERVIÇO DE AUTENTICAÇÃO
// ==========================================

export const authService = {

  // Consultar versão vigente dos Termos de Uso
  async getTermsVersion(): Promise<TermsVersionResponse> {
    const data = await request<TermsVersionResponse>(
      "/terms-version",
      {
        method: "GET",
      }
    );

    if (
      typeof data.currentVersion !== "string" ||
      data.currentVersion.trim().length === 0
    ) {
      throw new Error(
        "Não foi possível identificar a versão vigente dos Termos de Uso."
      );
    }

    return data;
  },

  // Cadastro de usuário
  async register(
    name: string,
    email: string,
    password: string,
    terms: TermsAcceptance
  ): Promise<AuthResponse> {
    if (terms?.termsAccepted !== true) {
      throw new Error(
        "Você precisa aceitar os Termos de Uso para criar sua conta."
      );
    }

    if (
      typeof terms.termsAcceptedVersion !== "string" ||
      !terms.termsAcceptedVersion.trim()
    ) {
      throw new Error(
        "A versão dos Termos de Uso é inválida."
      );
    }

    const data = await request<AuthResponse>(
      "/register",
      {
        method: "POST",

        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,

          termsAccepted: terms.termsAccepted,
          termsAcceptedVersion:
            terms.termsAcceptedVersion,
        }),
      }
    );

    return validateAuthResponse(data);
  },

  // Login de usuário
  async login(
    email: string,
    password: string
  ): Promise<AuthResponse> {
    const data = await request<AuthResponse>(
      "/login",
      {
        method: "POST",

        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      }
    );

    return validateAuthResponse(data);
  },

  // Consultar usuário autenticado
  async me(
    token: string
  ): Promise<{ user: AuthUser }> {
    if (!token.trim()) {
      throw new Error(
        "Sua sessão expirou. Faça login novamente."
      );
    }

    const data = await request<{
      user: AuthUser;
    }>("/me", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!isValidUser(data.user)) {
      throw new Error(
        "O servidor retornou dados de usuário inválidos."
      );
    }

    return data;
  },
};
