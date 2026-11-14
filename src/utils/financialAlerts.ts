
import type { Transaction } from "../types";
import { calculateMonthlyComparison } from "./monthlyComparison";
import type { Budget } from "../hooks/useBudgets";
import { calculateBudgetProgress } from "./budgetCalculations";

export interface FinancialAlert {
  id: string;
  title: string;
  description: string;
  severity: "warning" | "danger" | "success";
}

export function generateFinancialAlerts(
    transactions: Transaction[],
    budgets: Budget[] = []
  ): FinancialAlert[] {
      const alerts: FinancialAlert[] = [];
      const today = new Date();

      const monthKey = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      ].join("-");

    if (transactions.length === 0 && budgets.length === 0) {
    return [];
    }

      const comparison = calculateMonthlyComparison(transactions);
      const { current, expensesChange } = comparison;

  // Alerta 1: despesas superiores às receitas
  if (current.expenses > current.income && current.expenses > 0) {
    alerts.push({
      id: `negative-balance-${monthKey}`,
      title: "Orçamento mensal negativo",
      description:
        "Suas despesas superaram suas receitas neste mês. Revise seus gastos e prioridades.",
      severity: "danger",
    });
  }

  // Alerta 2: aumento de despesas superior a 20%
  if (expensesChange !== null && expensesChange > 20) {
    alerts.push({
      id: `expenses-increase-${monthKey}`,
      title: "Aumento de despesas",
      description: `Suas despesas aumentaram ${expensesChange.toFixed(1)}% em relação ao mês anterior.`,
      severity: "warning",
    });
  }

  // Considera somente as despesas do mês atual.
  // Mantém compatibilidade com datas DD/MM/AAAA.

  const currentMonthExpenses = transactions.filter((item) => {
    if (item.type !== "expense") return false;

    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(item.date);
    if (!match) return false;

    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);

    const date = new Date(year, month - 1, day);

    return (
      date.getFullYear() === year &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear() &&
      date.getDate() === day
    );
  });

  const expensesByCategory = currentMonthExpenses.reduce<
    Record<string, number>
  >((acc, item) => {
    acc[item.category] = (acc[item.category] ?? 0) + item.amount;
    return acc;
  }, {});

  const largestCategory = Object.entries(expensesByCategory)
    .sort((a, b) => b[1] - a[1])[0];

  // Alerta 3: uma categoria representa mais de 40% das despesas
  if (largestCategory && current.expenses > 0) {
    const percentage =
      (largestCategory[1] / current.expenses) * 100;

    if (percentage > 40) {
      alerts.push({
        id: `category-concentration-${monthKey}`,
        title: "Concentração de gastos",
        description: `${largestCategory[0]} representa ${percentage.toFixed(1)}% das despesas deste mês.`,
        severity: "warning",
      });
    }
  }
  const budgetProgress = calculateBudgetProgress(
  budgets,
  transactions,
  monthKey
);

  budgetProgress.forEach((budget) => {
    if (budget.status === "exceeded") {
      alerts.push({
        id: `budget-exceeded-${budget.id}`,
        title: `Limite ultrapassado: ${budget.category}`,
        description:
          `Você gastou ${budget.percentage.toFixed(1)}% ` +
          `do orçamento de ${budget.category}. ` +
          `O limite foi ultrapassado em ` +
          `${Math.abs(budget.remaining).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
          })}.`,
        severity: "danger",
      });
    } else if (budget.status === "warning") {
      alerts.push({
        id: `budget-warning-${budget.id}`,
        title: `Atenção ao orçamento: ${budget.category}`,
        description:
          `Você já utilizou ${budget.percentage.toFixed(1)}% ` +
          `do orçamento de ${budget.category}.`,
        severity: "warning",
      });
    }
  });

  // Mensagem positiva quando não há alertas
  if (alerts.length === 0) {
    alerts.push({
      id: `healthy-budget-${monthKey}`,
      title: "Nenhum alerta identificado",
      description:
        "Não encontramos situações que ultrapassem os limites definidos para os alertas.",
      severity: "success",
    });
  }

  return alerts;
}
