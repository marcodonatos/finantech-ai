import type { Transaction } from "../types";

export interface CashFlowItem {
  month: string;
  income: number;
  expenses: number;
  timestamp: number;
}

function parseTransactionDate(value: string): Date | null {
  let day: number;
  let month: number;
  let year: number;

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    [day, month, year] = value.split("/").map(Number);
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    [year, month, day] = value.split("-").map(Number);
  } else {
    return null;
  }

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

export function calculateCashFlow(
  transactions: Transaction[]
): CashFlowItem[] {
  const monthlyData = new Map<string, CashFlowItem>();

  transactions.forEach((transaction) => {
    const date = parseTransactionDate(transaction.date);

    if (!date) return;

    const year = date.getFullYear();
    const month = date.getMonth();

    const key = `${year}-${String(month + 1).padStart(2, "0")}`;

    if (!monthlyData.has(key)) {
      monthlyData.set(key, {
        month: new Intl.DateTimeFormat("pt-BR", {
          month: "short",
          year: "2-digit",
        }).format(date),
        income: 0,
        expenses: 0,
        timestamp: new Date(year, month, 1).getTime(),
      });
    }

    const item = monthlyData.get(key)!;

    if (transaction.type === "income") {
      item.income += transaction.amount;
    } else {
      item.expenses += transaction.amount;
    }
  });

  return Array.from(monthlyData.values()).sort(
    (a, b) => a.timestamp - b.timestamp
  );
}
