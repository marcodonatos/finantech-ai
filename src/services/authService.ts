
import { API_BASE_URL } from "../config/api";

import {
  authenticatedFetch,
} from "./authenticatedFetch";

import {
  getSessionSnapshot,
  isCurrentSession,
} from "../utils/authSession";

// ==========================================
// 1. CONFIGURAÇÕES
// ==========================================

const MAX_PASSWORD_BYTES = 72;

const MIN_PASSWORD_LENGTH = 8;

const PUBLIC_REQUEST_TIMEOUT = 15_000;

const SESSION_EXPIRED_MESSAGE =
  "Sua sessão expirou. Faça login novamente.";

const SESSION_CHANGED_MESSAGE =
  "A sessão foi alterada durante a operação.";

const REQUEST_TIMEOUT_MESSAGE =
  "O servidor demorou mais que o esperado para responder. Tente novamente.";

// ==========================================
// 2. TIPAGENS DE AUTENTICAÇÃO
// ==========================================

export class AuthServiceError extends Error {
  public readonly status: number;

  public readonly code?: string;

  constructor(
    message: string,
    status: number,
    code?: string
  ) {
    super(message);

    this.name = "AuthServiceError";

    this.status = status;

    if (code !== undefined) {
      this.code = code;
    }
  }
}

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

type PublicAuthEndpoint =
  | "/login"
  | "/register"
  | "/terms-version";

// ==========================================
// 3. VALIDAR OBJETO
// ==========================================

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

// ==========================================
// 4. VALIDAR SENHA
// ==========================================

function validatePassword(
  password: string,
  isRegistration = false
): void {
  if (
    typeof password !== "string" ||
    password.length === 0
  ) {
    throw new Error(
      "Informe uma senha válida."
    );
  }

  if (
    isRegistration &&
    password.length < MIN_PASSWORD_LENGTH
  ) {
    throw new Error(
      "A senha deve possuir no mínimo 8 caracteres."
    );
  }

  const passwordBytes =
    new TextEncoder().encode(password).length;

  if (passwordBytes > MAX_PASSWORD_BYTES) {
    throw new Error(
      "A senha deve possuir no máximo 72 bytes."
    );
  }
}

// ==========================================
// 5. PROCESSAR RESPOSTA DA API
// ==========================================

async function readResponse(
  response: Response
): Promise<Record<string, unknown>> {
  let data: unknown;

  try {
    data = await response.json();
  } catch (error) {
    // Não ocultar cancelamentos ou
    // falhas durante a transferência.

    if (!(error instanceof SyntaxError)) {
      throw error;
    }

    data = null;
  }

  if (!response.ok) {
    const code = isRecord(data) && typeof data.code === "string"
      ? data.code : undefined;
    const message = response.status === 429
      ? "Muitas tentativas. Aguarde alguns minutos e tente novamente."
      : code === "TERMS_ACCEPTANCE_REQUIRED"
        ? "Você precisa aceitar a versão vigente dos Termos de Uso. Consulte os termos e tente novamente."
        : isRecord(data) && typeof data.message === "string" && data.message.trim()
          ? data.message
          : "Não foi possível concluir a operação.";

    throw new AuthServiceError(message, response.status, code);
  }

  if (!isRecord(data)) {
    throw new Error(
      "O servidor retornou uma resposta inválida."
    );
  }

  return data;
}

// ==========================================
// 6. REQUISIÇÕES PÚBLICAS
// ==========================================

async function publicRequest(
  endpoint: PublicAuthEndpoint,
  options: RequestInit = {}
): Promise<Record<string, unknown>> {
  if (
    endpoint !== "/login" &&
    endpoint !== "/register" &&
    endpoint !== "/terms-version"
  ) {
    throw new Error(
      "Endpoint de autenticação inválido."
    );
  }

  const headers = new Headers(
    options.headers
  );

  // Requisições públicas não devem
  // enviar credenciais da sessão atual.

  headers.delete("Authorization");

  if (typeof options.body === "string") {
    headers.set(
      "Content-Type",
      "application/json"
    );
  }

  if (typeof AbortSignal.any !== "function" ||
      typeof AbortSignal.prototype.throwIfAborted !== "function") {
    throw new Error("Atualize seu navegador para utilizar a autenticação com segurança.");
  }

  const controller = new AbortController();
  const timeoutReason = new DOMException(
    REQUEST_TIMEOUT_MESSAGE, "TimeoutError"
  );
  const signal = AbortSignal.any(options.signal
    ? [options.signal, controller.signal]
    : [controller.signal]);

  const timeoutId = setTimeout(() => {
    controller.abort(timeoutReason);
  }, PUBLIC_REQUEST_TIMEOUT);

  try {
    signal.throwIfAborted();
    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/auth${endpoint}`, {
        ...options,
        headers,
        signal,
        cache: "no-store",
        redirect: "error",
        credentials: "omit",
      });
    } catch (error) {
      if (signal.aborted) throw error;
      throw new Error("Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.");
    }

    const data = await readResponse(response);
    signal.throwIfAborted();
    return data;
  } catch (error) {
    if (signal.aborted) {
      if (signal.reason === timeoutReason) throw timeoutReason;
      throw new DOMException("A operação foi cancelada.", "AbortError");
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

// ==========================================
// 7. VALIDAR USUÁRIO
// ==========================================

function isValidUser(
  user: unknown
): user is AuthUser {
  if (!isRecord(user)) {
    return false;
  }

  return (
    typeof user.id === "string" &&
    user.id.trim().length > 0 &&

    typeof user.name === "string" &&
    user.name.trim().length > 0 &&

    typeof user.email === "string" &&
    user.email.trim().length > 0 &&

    typeof user.termsAccepted === "boolean" &&

    (
      user.termsAcceptedAt === null ||
      (
        typeof user.termsAcceptedAt === "string" &&
        Number.isFinite(
          Date.parse(user.termsAcceptedAt)
        )
      )
    ) &&

    (
      user.termsAcceptedVersion === null ||
      (
        typeof user.termsAcceptedVersion === "string" &&
        user.termsAcceptedVersion.trim().length > 0
      )
    )
  );
}

// ==========================================
// 8. NORMALIZAR USUÁRIO
// ==========================================

function normalizeUser(
  user: unknown
): AuthUser {
  if (!isValidUser(user)) {
    throw new Error(
      "O servidor retornou dados de usuário inválidos."
    );
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,

    termsAccepted: user.termsAccepted,
    termsAcceptedAt: user.termsAcceptedAt,
    termsAcceptedVersion:
      user.termsAcceptedVersion,
  };
}

// ==========================================
// 9. VALIDAR RESPOSTA DE AUTENTICAÇÃO
// ==========================================

function validateAuthResponse(
  data: unknown
): AuthResponse {
  if (
    !isRecord(data) ||
    typeof data.token !== "string" ||
    data.token.length === 0 ||
    data.token.length > 4096 ||
    !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(
      data.token
    )
  ) {
    throw new Error(
      "O servidor retornou dados de autenticação inválidos."
    );
  }

  return {
    user: normalizeUser(data.user),
    token: data.token,
  };
}

// ==========================================
// 10. SERVIÇO DE AUTENTICAÇÃO
// ==========================================

export const authService = {
  // ========================================
  // CONSULTAR VERSÃO DOS TERMOS
  // ========================================

  async getTermsVersion(signal?: AbortSignal):
    Promise<TermsVersionResponse> {
    const data = await publicRequest(
      "/terms-version",
      {
        method: "GET",
        signal,
      }
    );

    if (
      typeof data.currentVersion !== "string" ||
      !data.currentVersion.trim()
    ) {
      throw new Error(
        "Não foi possível identificar a versão vigente dos Termos de Uso."
      );
    }

    return {
      currentVersion: data.currentVersion,
    };
  },

  // ========================================
  // CADASTRAR USUÁRIO
  // ========================================

  async register(
    name: string,
    email: string,
    password: string,
    terms: TermsAcceptance,
    signal?: AbortSignal
  ): Promise<AuthResponse> {
    validatePassword(password, true);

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

    const data = await publicRequest(
      "/register",
      {
        method: "POST",
        signal,

        body: JSON.stringify({
          name: name.trim(),

          email:
            email.trim().toLowerCase(),

          password,

          termsAccepted:
            terms.termsAccepted,

          termsAcceptedVersion:
            terms.termsAcceptedVersion,
        }),
      }
    );

    return validateAuthResponse(data);
  },

  // ========================================
  // REALIZAR LOGIN
  // ========================================

  async login(
    email: string,
    password: string,
    signal?: AbortSignal
  ): Promise<AuthResponse> {
    validatePassword(password);

    const data = await publicRequest(
      "/login",
      {
        method: "POST",
        signal,

        body: JSON.stringify({
          email:
            email.trim().toLowerCase(),

          password,
        }),
      }
    );

    return validateAuthResponse(data);
  },

  // ========================================
  // CONSULTAR USUÁRIO AUTENTICADO
  // ========================================

  async me(
    token: string,
    signal?: AbortSignal
  ): Promise<{ user: AuthUser }> {
    const session = getSessionSnapshot();

    if (
      !session ||
      session.token !== token
    ) {
      throw new Error(
        SESSION_EXPIRED_MESSAGE
      );
    }

    try {
      const response =
        await authenticatedFetch(
          "/auth/me",
          {
            method: "GET",
            signal,
          }
        );

      const data =
        await readResponse(response);

      signal?.throwIfAborted();

      // Validar novamente após receber
      // todo o conteúdo da resposta.

      if (!isCurrentSession(session)) {
        throw new Error(
          SESSION_CHANGED_MESSAGE
        );
      }

      return {
        user: normalizeUser(data.user),
      };
    } catch (error) {
      if (!isCurrentSession(session)) {
        throw new Error(
          SESSION_CHANGED_MESSAGE
        );
      }

      if (
        error instanceof Error &&
        error.name === "TimeoutError"
      ) {
        throw new DOMException(
          REQUEST_TIMEOUT_MESSAGE,
          "TimeoutError"
        );
      }

      throw error;
    }
  },
};
