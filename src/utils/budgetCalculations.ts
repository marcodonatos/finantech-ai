
import type { Transaction } from "../types";
import type { Budget } from "../hooks/useBudgets";

export interface BudgetProgress extends Budget {
  spent: number;
  remaining: number;
  percentage: number;
  status: "normal" | "warning" | "exceeded";
}

function getTransactionMonth(date: string): string | null {
  // Formato AAAA-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);

  // Formato DD/MM/AAAA
  const brMatch =
    /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date);

  let year: number;
  let month: number;
  let day: number;

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (brMatch) {
    day = Number(brMatch[1]);
    month = Number(brMatch[2]);
    year = Number(brMatch[3]);
  } else {
    return null;
  }

  const parsed = new Date(year, month - 1, day);

  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return `${year}-${String(month).padStart(2, "0")}`;
}

export function calculateBudgetProgress(
  budgets: Budget[],
  transactions: Transaction[],
  month: string
): BudgetProgress[] {
  return budgets
    .filter((budget) => budget.month === month)
    .map((budget) => {
      const spent = transactions
        .filter((transaction) => {
          if (transaction.type !== "expense") {
            return false;
          }

          const transactionMonth =
            getTransactionMonth(transaction.date);

          const sameCategory =
            transaction.category.trim().toLowerCase() ===
            budget.category.trim().toLowerCase();

          return (
            transactionMonth === month &&
            sameCategory
          );
        })
        .reduce(
          (total, transaction) =>
            total + transaction.amount,
          0
        );

      const remaining = budget.limit - spent;

      const percentage =
        budget.limit > 0
          ? (spent / budget.limit) * 100
          : 0;

      const status =
        percentage > 100
          ? "exceeded"
          : percentage >= 80
            ? "warning"
            : "normal";

      return {
        ...budget,
        spent,
        remaining,
        percentage,
        status,
      };
    });
}
