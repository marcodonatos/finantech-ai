
import { API_BASE_URL } from "../config/api";

const TOKEN_KEY = "finantech-auth-token";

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
// 2. COMUNICAÇÃO COM A API
// ==========================================

async function request(
  options: RequestInit = {}
): Promise<TermsStatus> {
  const token = sessionStorage.getItem(TOKEN_KEY);

  if (!token?.trim()) {
    throw new Error(
      "Sua sessão expirou. Faça login novamente."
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
      `${API_BASE_URL}/terms`,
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

  // ==========================================
  // 3. TRATAMENTO DE ERROS
  // ==========================================

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(
        "Sua sessão expirou. Faça login novamente."
      );
    }

    if (response.status === 429) {
      throw new Error(
        "Muitas requisições. Aguarde alguns minutos e tente novamente."
      );
    }

    if (
      data?.code === "TERMS_ACCEPTANCE_REQUIRED"
    ) {
      throw new Error(
        "A versão dos Termos de Uso pode ter sido atualizada. Consulte o documento vigente e tente novamente."
      );
    }

    throw new Error(
      typeof data?.message === "string"
        ? data.message
        : "Não foi possível concluir a operação."
    );
  }

  // ==========================================
  // 4. VALIDAÇÃO DA RESPOSTA
  // ==========================================

  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||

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

  // Verificar consistência de um aceite válido.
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
// 5. CONSULTAR STATUS DO ACEITE
// ==========================================

export async function getTermsStatus(): Promise<TermsStatus> {
  return request({
    method: "GET",
  });
}

// ==========================================
// 6. REGISTRAR ACEITE DOS TERMOS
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
