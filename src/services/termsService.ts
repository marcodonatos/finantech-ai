
import {
  authenticatedFetch,
} from "./authenticatedFetch";

import {
  getSessionToken,
} from "../utils/authSession";

// ==========================================
// 1. TIPAGENS
// ==========================================

export interface TermsStatus {
  accepted: boolean;
  acceptedAt: string | null;
  acceptedVersion: string | null;
  currentVersion: string;
}

interface TermsAcceptanceBody {
  accepted: true;
  version: string;
}

// ==========================================
// 2. PROTEÇÃO DA SESSÃO
// ==========================================

function requireSessionToken(): string {
  const token = getSessionToken();

  if (!token?.trim()) {
    throw new Error(
      "Sua sessão expirou. Faça login novamente."
    );
  }

  return token;
}

function ensureCurrentSession(
  requestToken: string
): void {
  if (getSessionToken() !== requestToken) {
    throw new Error(
      "A sessão foi alterada durante a operação."
    );
  }
}

// ==========================================
// 3. VALIDAR RESPOSTA DOS TERMOS
// ==========================================

function validateTermsStatus(
  value: unknown
): TermsStatus {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error(
      "O servidor retornou informações inválidas sobre os Termos de Uso."
    );
  }

  const data =
    value as Record<string, unknown>;

  if (
    typeof data.accepted !== "boolean" ||

    typeof data.currentVersion !== "string" ||
    !data.currentVersion.trim() ||

    !(
      data.acceptedAt === null ||
      (
        typeof data.acceptedAt === "string" &&
        Number.isFinite(
          Date.parse(data.acceptedAt)
        )
      )
    ) ||

    !(
      data.acceptedVersion === null ||
      (
        typeof data.acceptedVersion === "string" &&
        data.acceptedVersion.trim().length > 0
      )
    )
  ) {
    throw new Error(
      "O servidor retornou informações inválidas sobre os Termos de Uso."
    );
  }

  // Verificar consistência do aceite.

  if (
    data.accepted === true &&
    (
      data.acceptedAt === null ||
      data.acceptedVersion !== data.currentVersion
    )
  ) {
    throw new Error(
      "O servidor retornou um registro de aceite inconsistente."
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
// 4. COMUNICAÇÃO COM A API
// ==========================================

async function request(
  options: RequestInit = {}
): Promise<TermsStatus> {
  const requestToken = requireSessionToken();

  const response = await authenticatedFetch(
    "/terms",
    options
  );

  const data: unknown = await response
    .json()
    .catch(() => null);

  // Impedir processamento de respostas
  // pertencentes a uma sessão anterior.

  ensureCurrentSession(requestToken);

  // ========================================
  // 5. TRATAMENTO DE ERROS
  // ========================================

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error(
        "Muitas requisições. Aguarde alguns minutos e tente novamente."
      );
    }

    const errorData =
      data &&
      typeof data === "object" &&
      !Array.isArray(data)
        ? data as Record<string, unknown>
        : null;

    if (
      errorData?.code ===
      "TERMS_ACCEPTANCE_REQUIRED"
    ) {
      throw new Error(
        "A versão dos Termos de Uso pode ter sido atualizada. Consulte o documento vigente e tente novamente."
      );
    }

    throw new Error(
      typeof errorData?.message === "string"
        ? errorData.message
        : "Não foi possível concluir a operação."
    );
  }

  return validateTermsStatus(data);
}

// ==========================================
// 6. CONSULTAR STATUS DO ACEITE
// ==========================================

export async function getTermsStatus(): Promise<TermsStatus> {
  return request({
    method: "GET",
  });
}

// ==========================================
// 7. REGISTRAR ACEITE DOS TERMOS
// ==========================================

export async function acceptTerms(
  version: string
): Promise<TermsStatus> {
  if (
    typeof version !== "string" ||
    !version.trim()
  ) {
    throw new Error(
      "A versão dos Termos de Uso é inválida."
    );
  }

  const body: TermsAcceptanceBody = {
    accepted: true,
    version,
  };

  const status = await request({
    method: "POST",
    body: JSON.stringify(body),
  });

  // Confirmar que o servidor registrou
  // exatamente a versão apresentada.

  if (
    !status.accepted ||
    status.acceptedVersion !== version ||
    status.currentVersion !== version
  ) {
    throw new Error(
      "Não foi possível confirmar o aceite da versão apresentada dos Termos de Uso."
    );
  }

  return status;
}
