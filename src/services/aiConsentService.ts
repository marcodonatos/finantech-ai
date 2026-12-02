
import { API_BASE_URL } from "../config/api";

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

// ==========================================
// 2. COMUNICAÇÃO COM A API
// ==========================================

async function consentRequest(
  method: "GET" | "POST" | "DELETE",
  body?: ConsentBody
): Promise<AIConsent> {
  const token = sessionStorage.getItem(
    "finantech-auth-token"
  );

  if (!token) {
    throw new Error(
      "Sua sessão expirou. Faça login novamente."
    );
  }

  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}/ai-consent`,
      {
        method,

        headers: {
          Authorization: `Bearer ${token}`,

          ...(body
            ? {
                "Content-Type": "application/json",
              }
            : {}),
        },

        body: body
          ? JSON.stringify(body)
          : undefined,

        cache: "no-store",
      }
    );
  } catch {
    throw new Error(
      "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente."
    );
  }

  if (response.status === 401) {
    throw new Error(
      "Sua sessão expirou. Faça login novamente."
    );
  }

  const data = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    throw new Error(
      typeof data?.message === "string"
        ? data.message
        : "Não foi possível gerenciar a autorização."
    );
  }

  if (
    !data ||
    typeof data.accepted !== "boolean" ||
    typeof data.currentVersion !== "string" ||
    !(
      data.acceptedAt === null ||
      typeof data.acceptedAt === "string"
    ) ||
    !(
      data.acceptedVersion === null ||
      typeof data.acceptedVersion === "string"
    )
  ) {
    throw new Error(
      "O servidor retornou uma autorização inválida."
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
// 3. CONSULTAR CONSENTIMENTO
// ==========================================

export function getAIConsent(): Promise<AIConsent> {
  return consentRequest("GET");
}

// ==========================================
// 4. CONCEDER CONSENTIMENTO
// ==========================================

export function acceptAIConsent(
  version: string
): Promise<AIConsent> {
  return consentRequest("POST", {
    accepted: true,
    version,
  });
}

// ==========================================
// 5. REVOGAR CONSENTIMENTO
// ==========================================

export function revokeAIConsent(): Promise<AIConsent> {
  return consentRequest("DELETE");
}
