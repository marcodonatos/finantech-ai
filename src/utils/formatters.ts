
const LOCALE = "pt-BR";

const currencyFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formata valores monetários em reais.
 * Exemplo: R$ 1.500,00
 */
export function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) return "—";

  return currencyFormatter.format(value);
}

/**
 * Formata porcentagens.
 * Recebe 95 para representar 95,00%.
 */
export function formatPercentage(
  value: number,
  decimals = 2
): string {
  if (!Number.isFinite(value)) return "—";

  return new Intl.NumberFormat(LOCALE, {
    style: "percent",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value / 100);
}

/**
 * Formata valores numéricos.
 */
export function formatNumber(
  value: number,
  decimals = 2
): string {
  if (!Number.isFinite(value)) return "—";

  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Formata quantidades de ativos.
 * Preserva até oito casas decimais.
 */
export function formatQuantity(value: number): string {
  if (!Number.isFinite(value)) return "—";

  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 8,
  }).format(value);
}

/**
 * Formata datas financeiras sem deslocamento de fuso.
 * Exemplo: 2026-12-01 → 01/12/2026
 */
export function formatDate(
  value: string | Date | null | undefined
): string {
  if (!value) return "—";

  const date =
    value instanceof Date
      ? value
      : new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(LOCALE, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Formata meses de referência.
 * Exemplo: 2026-12 → Dezembro de 2026
 */
export function formatMonth(value: string): string {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    return "—";
  }

  const date = new Date(`${value}-01T00:00:00Z`);

  const formatted = new Intl.DateTimeFormat(LOCALE, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);

  return (
    formatted.charAt(0).toUpperCase() +
    formatted.slice(1)
  );
}

/**
 * Formata rentabilidade com sinal positivo ou negativo.
 */
export function formatReturn(value: number): string {
  if (!Number.isFinite(value)) return "—";

  return new Intl.NumberFormat(LOCALE, {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: "exceptZero",
  }).format(value / 100);
}

/**
 * Formata valores compactos para gráficos.
 */
export function formatCompactCurrency(
  value: number
): string {
  if (!Number.isFinite(value)) return "—";

  return new Intl.NumberFormat(LOCALE, {
    notation: "compact",
    compactDisplay: "short",
    maximumFractionDigits: 1,
  }).format(value);
}
