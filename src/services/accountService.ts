
import { API_BASE_URL } from "../config/api";

const TOKEN_KEY = "finantech-auth-token";

// ==========================================
// 1. TIPAGEM DOS DADOS DA CONTA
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
// 2. COMUNICAÇÃO COM A API
// ==========================================

async function request(
  endpoint = "",
  options: RequestInit = {}
): Promise<Response> {
  const token = sessionStorage.getItem(TOKEN_KEY);

  if (!token) {
    throw new Error(
      "Sessão inválida. Realize o login novamente."
    );
  }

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
      `${API_BASE_URL}/account${endpoint}`,
      {
        ...options,
        headers,
        cache: "no-store",
      }
    );
  } catch {
    throw new Error(
      "Não foi possível conectar ao servidor. Verifique sua conexão."
    );
  }

  if (!response.ok) {
    const data = await response
      .json()
      .catch(() => null);

    if (response.status === 401) {
      throw new Error(
        "Sessão inválida ou expirada. Realize o login novamente."
      );
    }

    if (response.status === 429) {
      throw new Error(
        "Muitas solicitações. Aguarde alguns minutos e tente novamente."
      );
    }

    if (data?.code === "INVALID_PASSWORD") {
      throw new Error(
        "A senha informada está incorreta."
      );
    }

    if (
      data?.code === "INVALID_DELETE_CONFIRMATION"
    ) {
      throw new Error(
        "Confirme corretamente a exclusão da conta."
      );
    }

    if (data?.code === "ACCOUNT_DELETE_CONFLICT") {
      throw new Error(
        "Não foi possível concluir a exclusão. Autentique-se novamente."
      );
    }

    throw new Error(
      typeof data?.message === "string"
        ? data.message
        : "Não foi possível concluir a solicitação."
    );
  }

  return response;
}

// ==========================================
// 3. VALIDAÇÃO DAS RESPOSTAS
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

function isDate(value: unknown): boolean {
  return (
    typeof value === "string" &&
    Number.isFinite(Date.parse(value))
  );
}

function isNullableDate(value: unknown): boolean {
  return value === null || isDate(value);
}

function isNullableString(value: unknown): boolean {
  return (
    value === null ||
    (
      typeof value === "string" &&
      value.trim().length > 0
    )
  );
}

function isValidCount(value: unknown): boolean {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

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
    typeof user.id === "string" &&
    user.id.length > 0 &&
    typeof user.name === "string" &&
    typeof user.email === "string" &&
    isDate(user.createdAt) &&
    isDate(user.updatedAt) &&

    typeof terms.accepted === "boolean" &&
    isNullableDate(terms.acceptedAt) &&
    isNullableString(terms.acceptedVersion) &&
    typeof terms.currentVersion === "string" &&
    terms.currentVersion.length > 0 &&

    (
      !terms.accepted ||
      (
        terms.acceptedAt !== null &&
        terms.acceptedVersion === terms.currentVersion
      )
    ) &&

    typeof aiConsent.recordedConsent === "boolean" &&
    isNullableDate(aiConsent.acceptedAt) &&
    isNullableString(aiConsent.acceptedVersion) &&

    isValidCount(dataSummary.transactions) &&
    isValidCount(dataSummary.budgets) &&
    isValidCount(dataSummary.goals) &&
    isValidCount(dataSummary.investments)
  );
}

// ==========================================
// 4. CONSULTAR INFORMAÇÕES DA CONTA
// ==========================================

export async function getAccount(): Promise<AccountInfo> {
  const response = await request();

  const data: unknown = await response
    .json()
    .catch(() => null);

  if (!isValidAccount(data)) {
    throw new Error(
      "O servidor retornou informações inválidas da conta."
    );
  }

  return data;
}

// ==========================================
// 5. EXPORTAR DADOS PESSOAIS E FINANCEIROS
// ==========================================

export async function exportAccountData(): Promise<void> {
  const response = await request("/export");

  const contentType =
    response.headers.get("Content-Type") || "";

  if (
    !contentType.toLowerCase().includes(
      "application/json"
    )
  ) {
    throw new Error(
      "O servidor retornou um arquivo inválido."
    );
  }

  const blob = await response.blob();

  if (blob.size === 0) {
    throw new Error(
      "O arquivo de exportação está vazio."
    );
  }

  const date = new Date()
    .toISOString()
    .slice(0, 10);

  const filename = `finantech-dados-${date}.json`;

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  try {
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
// 6. EXCLUIR CONTA
// ==========================================

export async function deleteAccount(
  data: DeleteAccountData
): Promise<DeleteAccountResponse> {
  if (
    typeof data.password !== "string" ||
    data.password.length === 0 ||
    data.password.length > 128
  ) {
    throw new Error(
      "Informe uma senha válida."
    );
  }

  if (data.confirmation !== "EXCLUIR") {
    throw new Error(
      'Digite "EXCLUIR" para confirmar.'
    );
  }

  const response = await request("", {
    method: "DELETE",

    body: JSON.stringify({
      password: data.password,
      confirmation: data.confirmation,
    }),
  });

  const result: unknown = await response
    .json()
    .catch(() => null);

  if (
    !isObject(result) ||
    result.success !== true ||
    typeof result.message !== "string"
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
// 7. EXPORTAÇÃO DO SERVIÇO
// ==========================================

export const accountService = {
  getAccount,
  exportAccountData,
  deleteAccount,
};

