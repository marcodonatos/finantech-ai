
import {
  authenticatedFetch,
} from "./authenticatedFetch";

import {
  getSessionSnapshot,
  isCurrentSession,
  type SessionSnapshot,
} from "../utils/authSession";

// ==========================================
// 1. TIPAGEM DO CONSENTIMENTO
// ==========================================

export interface AIConsent {
  accepted: boolean;
  acceptedAt: string | null;
  acceptedVersion: string | null;
  currentVersion: string;
}

interface ConsentBody {
  accepted: true;
  version: string;
}

type ConsentMethod = "GET" | "POST" | "DELETE";

// ==========================================
// 2. MENSAGENS PADRONIZADAS
// ==========================================

const SESSION_EXPIRED_MESSAGE =
  "Sua sessão expirou. Faça login novamente.";

const SESSION_CHANGED_MESSAGE =
  "A sessão foi alterada durante a operação.";

const TIMEOUT_MESSAGE =
  "O servidor demorou para responder. Consulte novamente o status da autorização.";

const INVALID_RESPONSE_MESSAGE =
  "O servidor retornou informações inválidas sobre o consentimento.";

// ==========================================
// 3. PROTEÇÃO DA SESSÃO
// ==========================================

function requireSession(): SessionSnapshot {
  const session = getSessionSnapshot();

  if (!session) {
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }

  return session;
}

function ensureCurrentSession(
  session: SessionSnapshot
): void {
  if (!isCurrentSession(session)) {
    throw new Error(SESSION_CHANGED_MESSAGE);
  }
}

function ensureActiveOperation(
  session: SessionSnapshot,
  signal?: AbortSignal
): void {
  ensureCurrentSession(session);

  signal?.throwIfAborted();
}

// ==========================================
// 4. IDENTIFICAR CANCELAMENTOS E TIMEOUTS
// ==========================================

function isCancellationError(
  error: unknown
): boolean {
  return (
    error instanceof Error &&
    (
      error.name === "AbortError" ||
      error.name === "TimeoutError"
    )
  );
}

// ==========================================
// 5. VALIDAR VERSÃO DO CONSENTIMENTO
// ==========================================

function isValidVersion(
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value === value.trim()
  );
}

// ==========================================
// 6. VALIDAR DATA DO CONSENTIMENTO
// ==========================================

function isValidConsentDate(
  value: unknown
): value is string {
  if (typeof value !== "string") {
    return false;
  }

  const timestamp = Date.parse(value);

  return (
    Number.isFinite(timestamp) &&
    timestamp > 0 &&
    timestamp <= Date.now()
  );
}

// ==========================================
// 7. VALIDAR RESPOSTA DO CONSENTIMENTO
// ==========================================

function validateAIConsent(
  value: unknown
): AIConsent {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error(INVALID_RESPONSE_MESSAGE);
  }

  const data =
    value as Record<string, unknown>;

  if (
    typeof data.accepted !== "boolean" ||

    !isValidVersion(data.currentVersion) ||

    !(
      data.acceptedAt === null ||
      isValidConsentDate(data.acceptedAt)
    ) ||

    !(
      data.acceptedVersion === null ||
      isValidVersion(data.acceptedVersion)
    )
  ) {
    throw new Error(INVALID_RESPONSE_MESSAGE);
  }

  if (
    data.accepted === true &&
    (
      data.acceptedAt === null ||
      data.acceptedVersion !==
        data.currentVersion
    )
  ) {
    throw new Error(
      "O servidor retornou um registro de consentimento inconsistente."
    );
  }

  return {
    accepted: data.accepted,
    acceptedAt: data.acceptedAt,
    acceptedVersion: data.acceptedVersion,
    currentVersion: data.currentVersion,
  };
}

// ==========================================
// 8. TRATAMENTO SEGURO DE ERROS HTTP
// ==========================================

function getHTTPError(
  status: number
): Error {
  switch (status) {
    case 400:
    case 409:
      return new Error(
        "Não foi possível validar a autorização apresentada. Consulte novamente o consentimento."
      );

    case 401:
      return new Error(
        SESSION_EXPIRED_MESSAGE
      );

    case 403:
      return new Error(
        "Você não possui autorização para realizar esta operação."
      );

    case 408:
    case 504:
      return new DOMException(
        TIMEOUT_MESSAGE,
        "TimeoutError"
      );

    case 429:
      return new Error(
        "Muitas solicitações. Aguarde alguns minutos e tente novamente."
      );

    case 500:
    case 502:
    case 503:
      return new Error(
        "O serviço de autorização está temporariamente indisponível."
      );

    default:
      return new Error(
        "Não foi possível gerenciar a autorização."
      );
  }
}

// ==========================================
// 9. COMUNICAÇÃO COM A API
// ==========================================

async function consentRequest(
  session: SessionSnapshot,
  method: ConsentMethod,
  body?: ConsentBody,
  signal?: AbortSignal
): Promise<AIConsent> {
  ensureActiveOperation(session, signal);

  const response = await authenticatedFetch(
    "/ai-consent",
    {
      method,

      ...(body !== undefined
        ? { body: JSON.stringify(body) }
        : {}),

      ...(signal !== undefined
        ? { signal }
        : {}),
    }
  );

  // Verificar a operação após receber
  // os cabeçalhos da resposta.

  try {
    ensureActiveOperation(session, signal);
  } catch (error) {
    void response.body?.cancel().catch(
      () => undefined
    );

    throw error;
  }

  // Não utilizar mensagens arbitrárias
  // retornadas pelo servidor.

  if (!response.ok) {
    void response.body?.cancel().catch(
      () => undefined
    );

    throw getHTTPError(response.status);
  }

  let data: unknown;

  try {
    data = await response.json();
  } catch (error) {
    ensureActiveOperation(session, signal);

    if (isCancellationError(error)) {
      throw error;
    }

    throw new Error(
      "Não foi possível interpretar a resposta do servidor. Consulte novamente o status da autorização."
    );
  }

  // Impedir processamento de respostas
  // pertencentes a operações antigas.

  ensureActiveOperation(session, signal);

  const consent = validateAIConsent(data);

  ensureActiveOperation(session, signal);

  return consent;
}

// ==========================================
// 10. CONSULTAR CONSENTIMENTO
// ==========================================

export async function getAIConsent(
  signal?: AbortSignal
): Promise<AIConsent> {
  const session = requireSession();

  const consent = await consentRequest(
    session,
    "GET",
    undefined,
    signal
  );

  ensureActiveOperation(session, signal);

  return consent;
}

// ==========================================
// 11. CONCEDER CONSENTIMENTO
// ==========================================

export async function acceptAIConsent(
  version: string,
  signal?: AbortSignal
): Promise<AIConsent> {
  if (!isValidVersion(version)) {
    throw new Error(
      "A versão do consentimento é inválida."
    );
  }

  const session = requireSession();

  const consent = await consentRequest(
    session,
    "POST",
    {
      accepted: true,
      version,
    },
    signal
  );

  ensureActiveOperation(session, signal);

  // Confirmar exatamente a versão
  // apresentada ao usuário.

  if (
    !consent.accepted ||
    consent.acceptedAt === null ||
    consent.acceptedVersion !== version ||
    consent.currentVersion !== version
  ) {
    throw new Error(
      "Não foi possível confirmar o consentimento da versão apresentada."
    );
  }

  return consent;
}

// ==========================================
// 12. REVOGAR CONSENTIMENTO
// ==========================================

export async function revokeAIConsent(
  signal?: AbortSignal
): Promise<AIConsent> {
  const session = requireSession();

  const consent = await consentRequest(
    session,
    "DELETE",
    undefined,
    signal
  );

  ensureActiveOperation(session, signal);

  // Confirmar a remoção dos registros
  // atuais do consentimento.

  if (
    consent.accepted !== false ||
    consent.acceptedAt !== null ||
    consent.acceptedVersion !== null
  ) {
    throw new Error(
      "Não foi possível confirmar a revogação do consentimento. Consulte novamente o status da autorização."
    );
  }

  return consent;
}
