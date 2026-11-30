
const API_URL = import.meta.env.VITE_API_URL ||"http://localhost:3001";

export interface AIConsent {
  accepted: boolean;
  acceptedAt: string | null;
  acceptedVersion: string | null;
  currentVersion: string;
}

async function consentRequest(
  method: "GET" | "POST" | "DELETE",
  body?: {
    accepted: boolean;
    version: string;
  }
): Promise<AIConsent> {
  const token = sessionStorage.getItem(
    "finantech-auth-token"
  );

  if (!token) {
    throw new Error(
      "Sua sessão expirou. Faça login novamente."
    );
  }

  const response = await fetch(
    `${API_URL}/api/ai-consent`,
    {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: body
        ? JSON.stringify(body)
        : undefined,
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message ||
        "Não foi possível gerenciar a autorização."
    );
  }

  return data as AIConsent;
}

export function getAIConsent(): Promise<AIConsent> {
  return consentRequest("GET");
}

export function acceptAIConsent(
  version: string
): Promise<AIConsent> {
  return consentRequest("POST", {
    accepted: true,
    version,
  });
}

export function revokeAIConsent(): Promise<AIConsent> {
  return consentRequest("DELETE");
}
