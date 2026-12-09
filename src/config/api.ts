
const configuredUrl =
  import.meta.env.VITE_API_URL?.trim();

if (!configuredUrl && import.meta.env.PROD) {
  throw new Error(
    "VITE_API_URL não configurada para produção."
  );
}

const baseUrl =
  configuredUrl || "http://localhost:3001";

const normalizedUrl = baseUrl
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

const parsedUrl = new URL(normalizedUrl);

const isLocalPreview =
  import.meta.env.MODE === "local-preview" &&
  window.location.origin === "http://localhost:4173" &&
  parsedUrl.origin === "http://localhost:3001";

if (
  parsedUrl.protocol !== "http:" &&
  parsedUrl.protocol !== "https:"
) {
  throw new Error(
    "Protocolo da API inválido."
  );
}

if (
  parsedUrl.username ||
  parsedUrl.password ||
  parsedUrl.search ||
  parsedUrl.hash
) {
  throw new Error(
    "VITE_API_URL contém informações não permitidas."
  );
}

if (
  import.meta.env.PROD &&
  parsedUrl.protocol !== "https:" &&
  !isLocalPreview
) {
  throw new Error(
    "A API de produção deve utilizar HTTPS."
  );
}

export const API_URL = normalizedUrl;

export const API_BASE_URL = `${API_URL}/api`;
