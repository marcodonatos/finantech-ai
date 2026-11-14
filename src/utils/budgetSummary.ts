
import type { Transaction } from "../types";
import type { Budget } from "../hooks/useBudgets";
import { calculateBudgetProgress } from "./budgetCalculations";

export interface BudgetSummary {
  totalBudget: number;
  totalSpent: number;
  remaining: number;
  percentage: number;
  exceededCategories: number;
  warningCategories: number;
}

export function calculateBudgetSummary(
  budgets: Budget[],
  transactions: Transaction[],
  month: string
): BudgetSummary {
  const progress = calculateBudgetProgress(
    budgets,
    transactions,
    month
  );

  const totalBudget = progress.reduce(
    (total, budget) => total + budget.limit,
    0
  );

  const totalSpent = progress.reduce(
    (total, budget) => total + budget.spent,
    0
  );

  const remaining = totalBudget - totalSpent;

  const percentage =
    totalBudget > 0
      ? (totalSpent / totalBudget) * 100
      : 0;

  const exceededCategories = progress.filter(
    (budget) => budget.status === "exceeded"
  ).length;

  const warningCategories = progress.filter(
    (budget) => budget.status === "warning"
  ).length;

  return {
    totalBudget,
    totalSpent,
    remaining,
    percentage,
    exceededCategories,
    warningCategories,
  };
}
