
import type { Transaction } from "../types";
import type { Budget } from "../hooks/useBudgets";
import { calculateBudgetProgress } from "./budgetCalculations";

export interface BudgetForecast {
  category: string;
  limit: number;
  spent: number;
  dailyAverage: number;
  projectedTotal: number;
  projectedDifference: number;
  projectedPercentage: number;
  risk: "low" | "medium" | "high";
}

export function calculateBudgetForecast(
  budgets: Budget[],
  transactions: Transaction[],
  month: string,
  referenceDate: Date = new Date()
): BudgetForecast[] {
  const [year, monthNumber] = month.split("-").map(Number);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(monthNumber) ||
    monthNumber < 1 ||
    monthNumber > 12
  ) {
    return [];
  }

  // Projeta apenas o mês atual.
  if (
    referenceDate.getFullYear() !== year ||
    referenceDate.getMonth() + 1 !== monthNumber
  ) {
    return [];
  }

  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const elapsedDays = referenceDate.getDate();

  const progress = calculateBudgetProgress(
    budgets,
    transactions,
    month
  );

  return progress.map((budget) => {
    const dailyAverage =
      elapsedDays > 0 ? budget.spent / elapsedDays : 0;

    const projectedTotal = dailyAverage * daysInMonth;

    const projectedDifference =
      budget.limit - projectedTotal;

    const projectedPercentage =
      budget.limit > 0
        ? (projectedTotal / budget.limit) * 100
        : 0;

    const risk =
      projectedPercentage > 100
        ? "high"
        : projectedPercentage >= 80
          ? "medium"
          : "low";

    return {
      category: budget.category,
      limit: budget.limit,
      spent: budget.spent,
      dailyAverage,
      projectedTotal,
      projectedDifference,
      projectedPercentage,
      risk,
    };
  });
}
