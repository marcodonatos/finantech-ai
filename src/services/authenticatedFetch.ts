
import { API_BASE_URL } from "../config/api";

import {
  getSessionSnapshot,
  isCurrentSession,
  notifySessionExpired,
} from "../utils/authSession";

// ==========================================
// 1. MENSAGENS PADRONIZADAS
// ==========================================

const SESSION_EXPIRED_MESSAGE =
  "Sua sessão expirou. Faça login novamente.";

const SESSION_CHANGED_MESSAGE =
  "A sessão foi alterada durante a operação.";

const REQUEST_TIMEOUT_MESSAGE =
  "O servidor demorou mais que o esperado para responder. Tente novamente.";

// ==========================================
// 2. CONFIGURAÇÃO DOS TIMEOUTS
// ==========================================

const REQUEST_TIMEOUTS = {
  default: 15_000,
  account: 30_000,
  export: 60_000,
  assistant: 45_000,
} as const;

// ==========================================
// 3. IDENTIFICAR TIMEOUT DO ENDPOINT
// ==========================================

function getRequestTimeout(
  endpoint: string
): number {
  const pathname = endpoint
    .split("?")[0]
    .replace(/\/+$/, "");

  if (pathname === "/account/export") {
    return REQUEST_TIMEOUTS.export;
  }

  if (
    pathname === "/assistant" ||
    pathname.startsWith("/assistant/")
  ) {
    return REQUEST_TIMEOUTS.assistant;
  }

  if (
    pathname === "/account" ||
    pathname.startsWith("/account/")
  ) {
    return REQUEST_TIMEOUTS.account;
  }

  return REQUEST_TIMEOUTS.default;
}

// ==========================================
// 4. VALIDAR URL DA REQUISIÇÃO
// ==========================================

function resolveAPIEndpoint(
  endpoint: string
): string {
  if (
    typeof endpoint !== "string" ||
    !endpoint.startsWith("/") ||
    endpoint.startsWith("//") ||
    endpoint.includes("\\") ||
    /[\u0000-\u0020\u007f]/.test(endpoint) ||
    endpoint.includes("#")
  ) {
    throw new Error(
      "Endpoint da API inválido."
    );
  }

  const pathname = endpoint.split("?")[0];

  if (
    pathname.includes("%") ||
    pathname.split("/").some(
      (segment) =>
        segment === "." ||
        segment === ".."
    )
  ) {
    throw new Error(
      "Endpoint da API inválido."
    );
  }

  const baseURL = new URL(
    `${API_BASE_URL.replace(/\/+$/, "")}/`
  );

  const requestURL = new URL(
    endpoint.slice(1),
    baseURL
  );

  if (
    requestURL.origin !== baseURL.origin ||
    !requestURL.pathname.startsWith(
      baseURL.pathname
    )
  ) {
    throw new Error(
      "Endpoint da API não autorizado."
    );
  }

  return requestURL.toString();
}

// ==========================================
// 5. VERIFICAR COMPATIBILIDADE
// ==========================================

function ensureAbortSignalSupport(): void {
  if (
    typeof AbortSignal.any !== "function" ||
    typeof AbortSignal.timeout !== "function" ||
    typeof AbortSignal.prototype
      .throwIfAborted !== "function"
  ) {
    throw new Error(
      "Seu navegador não suporta o gerenciamento seguro de requisições. Atualize-o e tente novamente."
    );
  }
}

// ==========================================
// 6. COMBINAR SINAIS DE CANCELAMENTO
// ==========================================

function combineAbortSignals(
  sessionSignal: AbortSignal,
  timeoutSignal: AbortSignal,
  requestSignal?: AbortSignal | null
): AbortSignal {
  const signals: AbortSignal[] = [
    sessionSignal,
    timeoutSignal,
  ];

  if (
    requestSignal &&
    requestSignal !== sessionSignal
  ) {
    signals.push(requestSignal);
  }

  return AbortSignal.any(signals);
}

// ==========================================
// 7. REQUISIÇÃO AUTENTICADA
// ==========================================

export async function authenticatedFetch(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  // ========================================
  // 8. VALIDAR ENDPOINT
  // ========================================

  const requestURL =
    resolveAPIEndpoint(endpoint);

  // ========================================
  // 9. CAPTURAR SESSÃO
  // ========================================

  const session = getSessionSnapshot();

  if (!session) {
    throw new Error(
      SESSION_EXPIRED_MESSAGE
    );
  }

  // ========================================
  // 10. CONFIGURAR CABEÇALHOS
  // ========================================

  const headers = new Headers(
    options.headers
  );

  headers.set(
    "Authorization",
    `Bearer ${session.token}`
  );

  if (
    typeof options.body === "string" &&
    !headers.has("Content-Type")
  ) {
    headers.set(
      "Content-Type",
      "application/json"
    );
  }

  // ========================================
  // 11. VALIDAR SESSÃO ANTES DO ENVIO
  // ========================================

  if (!isCurrentSession(session)) {
    throw new Error(
      SESSION_CHANGED_MESSAGE
    );
  }

  // ========================================
  // 12. CONFIGURAR TIMEOUT
  // ========================================

  ensureAbortSignalSupport();

  const timeoutMs =
    getRequestTimeout(endpoint);

  const timeoutSignal =
    AbortSignal.timeout(timeoutMs);

  // ========================================
  // 13. COMBINAR OS TRÊS SINAIS
  // ========================================

  const signal = combineAbortSignals(
    session.signal,
    timeoutSignal,
    options.signal
  );

  signal.throwIfAborted();

  // ========================================
  // 14. EXECUTAR REQUISIÇÃO
  // ========================================

  let response: Response;

  try {
    response = await fetch(
      requestURL,
      {
        ...options,
        headers,
        signal,
        cache: "no-store",
        redirect: "error",
        credentials: "omit",
      }
    );
  } catch (error) {
    // Priorizar mudança de sessão.

    if (!isCurrentSession(session)) {
      throw new Error(
        SESSION_CHANGED_MESSAGE
      );
    }

    // Identificar timeout centralizado.

    if (
      timeoutSignal.aborted &&
      signal.reason === timeoutSignal.reason
    ) {
      throw new DOMException(
        REQUEST_TIMEOUT_MESSAGE,
        "TimeoutError"
      );
    }

    // Preservar cancelamento individual.

    if (
      signal.aborted ||
      (
        error instanceof Error &&
        error.name === "AbortError"
      )
    ) {
      throw error;
    }

    // Falha de comunicação.

    throw new Error(
      "Não foi possível conectar ao servidor. Tente novamente."
    );
  }

  // ========================================
  // 15. VALIDAR SESSÃO APÓS RESPOSTA
  // ========================================

  if (!isCurrentSession(session)) {
    void response.body?.cancel().catch(
      () => undefined
    );

    throw new Error(
      SESSION_CHANGED_MESSAGE
    );
  }

  // ========================================
  // 16. VERIFICAR CANCELAMENTO
  // ========================================

  if (signal.aborted) {
    void response.body?.cancel().catch(
      () => undefined
    );

    if (
      timeoutSignal.aborted &&
      signal.reason === timeoutSignal.reason
    ) {
      throw new DOMException(
        REQUEST_TIMEOUT_MESSAGE,
        "TimeoutError"
      );
    }

    signal.throwIfAborted();
  }

  // ========================================
  // 17. TRATAR SESSÃO EXPIRADA
  // ========================================

  if (response.status === 401) {
    void response.body?.cancel().catch(
      () => undefined
    );

    notifySessionExpired(
      session.token,
      session.generation
    );

    throw new Error(
      SESSION_EXPIRED_MESSAGE
    );
  }

  // ========================================
  // 18. RETORNAR RESPOSTA
  // ========================================

  return response;
}
