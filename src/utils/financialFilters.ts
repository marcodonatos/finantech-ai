
import type { Transaction, Summary } from "../types";
import { calculateFinancialSummary } from "./financialCalculations";

export type FinancialPeriod = "month" | "3m" | "6m" | "all";

// Converte datas brasileiras ou ISO para AAAA-MM-DD
export function normalizeFinancialDate(
  date: string
): string {
  if (/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(date)) {
    return date.slice(0, 10);
  }

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(date)) {
    const [day, month, year] = date.split("/");

    return `${year}-${month}-${day}`;
  }

  return "";
}

export function filterTransactionsByPeriod(
  transactions: Transaction[],
  period: FinancialPeriod
): Transaction[] {
  if (period === "all") return transactions;

  const today = new Date();

  const months =
    period === "month" ? 1 : period === "3m" ? 3 : 6;

  const start = new Date(
    today.getFullYear(),
    today.getMonth() - (months - 1),
    1
  );

  const startKey = [
    start.getFullYear(),
    String(start.getMonth() + 1).padStart(2, "0"),
    "01",
  ].join("-");

  const end = new Date(
    today.getFullYear(),
    today.getMonth() + 1,
    1
  );

  const endKey = [
    end.getFullYear(),
    String(end.getMonth() + 1).padStart(2, "0"),
    "01",
  ].join("-");

  return transactions.filter((transaction) => {
    const date = normalizeFinancialDate(transaction.date);

    return date >= startKey && date < endKey;
  });
}

// Reutiliza o cálculo financeiro centralizado
export function calculateSummary(
  transactions: Transaction[]
): Summary {
  return calculateFinancialSummary(transactions);
}
