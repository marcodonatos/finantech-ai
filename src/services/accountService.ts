
import {
  authenticatedFetch,
} from "./authenticatedFetch";

import {
  getSessionSnapshot,
  isCurrentSession,
  type SessionSnapshot,
} from "../utils/authSession";

// ==========================================
// 1. CONFIGURAÇÕES
// ==========================================

const MAX_PASSWORD_BYTES = 72;

const SESSION_EXPIRED_MESSAGE =
  "Sua sessão expirou. Faça login novamente.";

const SESSION_CHANGED_MESSAGE =
  "A sessão foi alterada durante a operação.";

// ==========================================
// 2. TIPAGEM DOS DADOS DA CONTA
// ==========================================

export interface AccountInfo {
  user: {
    id: string;
    name: string;
    email: string;
    createdAt: string;
    updatedAt: string;
  };

  terms: {
    accepted: boolean;
    acceptedAt: string | null;
    acceptedVersion: string | null;
    currentVersion: string;
  };

  aiConsent: {
    recordedConsent: boolean;
    acceptedAt: string | null;
    acceptedVersion: string | null;
  };

  dataSummary: {
    transactions: number;
    budgets: number;
    goals: number;
    investments: number;
  };
}

export interface DeleteAccountData {
  password: string;
  confirmation: "EXCLUIR";
}

export interface DeleteAccountResponse {
  success: boolean;
  message: string;
}

// ==========================================
// 3. PROTEÇÃO DA SESSÃO
// ==========================================

function requireSession(): SessionSnapshot {
  const session = getSessionSnapshot();

  if (!session) {
    throw new Error(
      SESSION_EXPIRED_MESSAGE
    );
  }

  return session;
}

function ensureCurrentSession(
  session: SessionSnapshot
): void {
  if (!isCurrentSession(session)) {
    throw new Error(
      SESSION_CHANGED_MESSAGE
    );
  }
}

// ==========================================
// 4. FUNÇÕES AUXILIARES
// ==========================================

function isObject(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isNonEmptyString(
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0
  );
}

function isValidVersion(
  value: unknown
): value is string {
  return (
    isNonEmptyString(value) &&
    value === value.trim()
  );
}

function isDate(
  value: unknown
): boolean {
  if (typeof value !== "string") {
    return false;
  }

  const timestamp = Date.parse(value);

  return (
    Number.isFinite(timestamp) &&
    timestamp > 0
  );
}

function isNullableDate(
  value: unknown
): boolean {
  return value === null || isDate(value);
}

function isNullableVersion(
  value: unknown
): boolean {
  return (
    value === null ||
    isValidVersion(value)
  );
}

function isValidCount(
  value: unknown
): boolean {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

function isCancellation(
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

function discardResponse(
  response: Response
): void {
  void response.body?.cancel().catch(
    () => undefined
  );
}

// ==========================================
// 5. LEITURA SEGURA DE JSON
// ==========================================

async function readJson(
  response: Response,
  session: SessionSnapshot
): Promise<unknown> {
  try {
    const data: unknown =
      await response.json();

    ensureCurrentSession(session);

    return data;
  } catch (error) {
    ensureCurrentSession(session);

    if (isCancellation(error)) {
      throw error;
    }

    if (!response.ok) {
      return null;
    }

    throw new Error(
      "Não foi possível interpretar a resposta do servidor."
    );
  }
}

// ==========================================
// 6. COMUNICAÇÃO COM A API
// ==========================================

async function request(
  session: SessionSnapshot,
  endpoint = "",
  options: RequestInit = {}
): Promise<Response> {
  ensureCurrentSession(session);

  const response = await authenticatedFetch(
    `/account${endpoint}`,
    options
  );

  if (!isCurrentSession(session)) {
    discardResponse(response);

    throw new Error(
      SESSION_CHANGED_MESSAGE
    );
  }

  if (!response.ok) {
    const rawData = await readJson(
      response,
      session
    );

    const data = isObject(rawData)
      ? rawData
      : null;

    // ======================================
    // LIMITES DE REQUISIÇÕES
    // ======================================

    if (response.status === 429) {
      if (
        data?.code ===
        "ACCOUNT_EXPORT_RATE_LIMIT"
      ) {
        throw new Error(
          "Muitas solicitações de exportação. " +
          "Aguarde 15 minutos e tente novamente."
        );
      }

      if (
        data?.code ===
        "ACCOUNT_DELETE_RATE_LIMIT"
      ) {
        throw new Error(
          "Muitas tentativas de exclusão. " +
          "Aguarde 15 minutos e tente novamente."
        );
      }

      throw new Error(
        "Muitas solicitações. Aguarde alguns minutos e tente novamente."
      );
    }

    // ======================================
    // ERROS DE EXCLUSÃO
    // ======================================

    if (
      data?.code === "INVALID_PASSWORD"
    ) {
      throw new Error(
        "A senha informada está incorreta."
      );
    }

    if (
      data?.code ===
      "INVALID_DELETE_CONFIRMATION"
    ) {
      throw new Error(
        "Confirme corretamente a exclusão da conta."
      );
    }

    if (
      data?.code ===
      "ACCOUNT_DELETE_CONFLICT"
    ) {
      throw new Error(
        "Não foi possível concluir a exclusão. Autentique-se novamente."
      );
    }

    throw new Error(
      isNonEmptyString(data?.message)
        ? data.message
        : "Não foi possível concluir a solicitação."
    );
  }

  return response;
}

// ==========================================
// 7. VALIDAÇÃO DOS DADOS DA CONTA
// ==========================================

function isValidAccount(
  data: unknown
): data is AccountInfo {
  if (!isObject(data)) {
    return false;
  }

  const {
    user,
    terms,
    aiConsent,
    dataSummary,
  } = data;

  if (
    !isObject(user) ||
    !isObject(terms) ||
    !isObject(aiConsent) ||
    !isObject(dataSummary)
  ) {
    return false;
  }

  return (
    isNonEmptyString(user.id) &&
    isNonEmptyString(user.name) &&
    isNonEmptyString(user.email) &&

    isDate(user.createdAt) &&
    isDate(user.updatedAt) &&

    typeof terms.accepted === "boolean" &&
    isNullableDate(terms.acceptedAt) &&
    isNullableVersion(
      terms.acceptedVersion
    ) &&
    isValidVersion(
      terms.currentVersion
    ) &&

    (
      !terms.accepted ||
      (
        terms.acceptedAt !== null &&
        terms.acceptedVersion ===
          terms.currentVersion
      )
    ) &&

    typeof aiConsent.recordedConsent ===
      "boolean" &&

    isNullableDate(
      aiConsent.acceptedAt
    ) &&

    isNullableVersion(
      aiConsent.acceptedVersion
    ) &&

    isValidCount(
      dataSummary.transactions
    ) &&

    isValidCount(
      dataSummary.budgets
    ) &&

    isValidCount(
      dataSummary.goals
    ) &&

    isValidCount(
      dataSummary.investments
    )
  );
}

// ==========================================
// 8. CONSULTAR INFORMAÇÕES DA CONTA
// ==========================================

export async function getAccount():
  Promise<AccountInfo> {
  const session = requireSession();

  const response = await request(
    session
  );

  const data = await readJson(
    response,
    session
  );

  if (!isValidAccount(data)) {
    throw new Error(
      "O servidor retornou informações inválidas da conta."
    );
  }

  ensureCurrentSession(session);

  return data;
}

// ==========================================
// 9. VALIDAR ESTRUTURA DA EXPORTAÇÃO
// ==========================================

function isValidExport(
  value: unknown
): boolean {
  if (!isObject(value)) {
    return false;
  }

  const {
    metadata,
    account,
    privacy,
    summary,
    financialData,
  } = value;

  if (
    !isObject(metadata) ||
    !isObject(account) ||
    !isObject(privacy) ||
    !isObject(summary) ||
    !isObject(financialData)
  ) {
    return false;
  }

  return (
    metadata.application === "FinanTech AI" &&

    metadata.exportVersion === "1.0" &&

    metadata.currency === "BRL" &&

    isDate(metadata.exportedAt) &&

    isNonEmptyString(account.id) &&
    isNonEmptyString(account.name) &&
    isNonEmptyString(account.email) &&

    isObject(privacy.terms) &&
    isObject(privacy.aiConsent) &&

    Array.isArray(
      financialData.transactions
    ) &&

    Array.isArray(
      financialData.budgets
    ) &&

    Array.isArray(
      financialData.goals
    ) &&

    Array.isArray(
      financialData.investments
    ) &&

    summary.transactions ===
      financialData.transactions.length &&

    summary.budgets ===
      financialData.budgets.length &&

    summary.goals ===
      financialData.goals.length &&

    summary.investments ===
      financialData.investments.length
  );
}

// ==========================================
// 10. EXPORTAR DADOS DA CONTA
// ==========================================

export async function exportAccountData():
  Promise<void> {
  const session = requireSession();

  const response = await request(
    session,
    "/export"
  );

  const contentType =
    response.headers.get(
      "Content-Type"
    ) || "";

  const mediaType = contentType
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (mediaType !== "application/json") {
    discardResponse(response);

    throw new Error(
      "O servidor retornou um arquivo inválido."
    );
  }

  // ========================================
  // RECEBER ARQUIVO
  // ========================================

  const blob = await response.blob();

  ensureCurrentSession(session);

  if (blob.size === 0) {
    throw new Error(
      "O arquivo de exportação está vazio."
    );
  }

  // ========================================
  // VALIDAR CONTEÚDO DO ARQUIVO
  // ========================================

  let exportData: unknown;

  try {
    const content = await blob.text();

    ensureCurrentSession(session);

    exportData = JSON.parse(content);
  } catch (error) {
    ensureCurrentSession(session);

    if (isCancellation(error)) {
      throw error;
    }

    throw new Error(
      "O arquivo de exportação possui um conteúdo inválido."
    );
  }

  if (!isValidExport(exportData)) {
    throw new Error(
      "Não foi possível validar a estrutura do arquivo de exportação."
    );
  }

  ensureCurrentSession(session);

  // ========================================
  // PREPARAR DOWNLOAD
  // ========================================

  const date = new Date()
    .toISOString()
    .slice(0, 10);

  const filename =
    `finantech-dados-${date}.json`;

  const link = document.createElement("a");

  const url = URL.createObjectURL(blob);

  try {
    ensureCurrentSession(session);

    link.href = url;

    link.download = filename;

    document.body.appendChild(link);

    link.click();
  } finally {
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }
}

// ==========================================
// 11. EXCLUIR CONTA
// ==========================================

export async function deleteAccount(
  data: DeleteAccountData
): Promise<DeleteAccountResponse> {
  // ========================================
  // VALIDAR SENHA
  // ========================================

  if (
    typeof data.password !== "string" ||
    data.password.length === 0
  ) {
    throw new Error(
      "Informe uma senha válida."
    );
  }

  const passwordBytes =
    new TextEncoder().encode(
      data.password
    ).byteLength;

  if (passwordBytes > MAX_PASSWORD_BYTES) {
    throw new Error(
      "A senha deve possuir no máximo 72 bytes."
    );
  }

  // ========================================
  // VALIDAR CONFIRMAÇÃO
  // ========================================

  if (data.confirmation !== "EXCLUIR") {
    throw new Error(
      'Digite "EXCLUIR" para confirmar.'
    );
  }

  const session = requireSession();

  // ========================================
  // SOLICITAR EXCLUSÃO
  // ========================================

  const response = await request(
    session,
    "",
    {
      method: "DELETE",

      body: JSON.stringify({
        password: data.password,

        confirmation: data.confirmation,
      }),
    }
  );

  // ========================================
  // CONFIRMAR RESPOSTA
  // ========================================

  const result = await readJson(
    response,
    session
  );

  ensureCurrentSession(session);

  if (
    !isObject(result) ||
    result.success !== true ||
    !isNonEmptyString(result.message)
  ) {
    throw new Error(
      "Não foi possível confirmar a exclusão. Verifique a situação da sua conta."
    );
  }

  return {
    success: true,

    message: result.message,
  };
}

// ==========================================
// 12. EXPORTAÇÃO DO SERVIÇO
// ==========================================

export const accountService = {
  getAccount,
  exportAccountData,
  deleteAccount,
};
