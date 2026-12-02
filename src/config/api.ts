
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

if (
  import.meta.env.PROD &&
  parsedUrl.protocol !== "https:"
) {
  throw new Error(
    "A API de produção deve utilizar HTTPS."
  );
}

export const API_URL = normalizedUrl;

export const API_BASE_URL = `${API_URL}/api`;
