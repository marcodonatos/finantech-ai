
import type { Transaction } from "../types";

import { calculateMonthlyComparison } from "./monthlyComparison";

import type { Budget } from "../hooks/useBudgets";

import { calculateBudgetProgress } from "./budgetCalculations";

// ==========================================
// 1. TIPAGEM DOS ALERTAS
// ==========================================

export interface FinancialAlert {
  id: string;
  title: string;
  description: string;
  severity: "warning" | "danger" | "success";
}

// ==========================================
// 2. CONFIGURAÇÕES DOS ALERTAS
// ==========================================

const EXPENSE_INCREASE_THRESHOLD = 20;

const CATEGORY_CONCENTRATION_THRESHOLD = 40;

// ==========================================
// 3. VALIDAR DATA DA MOVIMENTAÇÃO
// ==========================================

function parseTransactionDate(
  value: string
): Date | null {
  const match =
    /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);

  if (!match) {
    return null;
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (
    day < 1 ||
    day > 31 ||
    month < 1 ||
    month > 12 ||
    year < 1
  ) {
    return null;
  }

  const date = new Date(0);

  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

// ==========================================
// 4. GERAR ALERTAS FINANCEIROS
// ==========================================

export function generateFinancialAlerts(
  transactions: Transaction[],
  budgets: Budget[] = []
): FinancialAlert[] {
  const alerts: FinancialAlert[] = [];

  if (
    transactions.length === 0 &&
    budgets.length === 0
  ) {
    return [];
  }

  const today = new Date();

  const monthKey = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
  ].join("-");

  const comparison =
    calculateMonthlyComparison(transactions);

  const { current, expensesChange } =
    comparison;

  // ========================================
  // 5. ORÇAMENTO MENSAL NEGATIVO
  // ========================================

  if (
    current.expenses > current.income &&
    current.expenses > 0
  ) {
    alerts.push({
      id: `negative-balance-${monthKey}`,

      title: "Orçamento mensal negativo",

      description:
        "Suas despesas superaram suas receitas neste mês. Revise seus gastos e prioridades.",

      severity: "danger",
    });
  }

  // ========================================
  // 6. AUMENTO DE DESPESAS
  // ========================================

  if (
    expensesChange !== null &&
    Number.isFinite(expensesChange) &&
    expensesChange > EXPENSE_INCREASE_THRESHOLD
  ) {
    alerts.push({
      id: `expenses-increase-${monthKey}`,

      title: "Aumento de despesas",

      description:
        `Suas despesas aumentaram ` +
        `${expensesChange.toFixed(1)}% ` +
        `em relação ao mês anterior.`,

      severity: "warning",
    });
  }

  // ========================================
  // 7. DESPESAS DO MÊS ATUAL
  // ========================================

  const currentMonthExpenses =
    transactions.filter((item) => {
      if (item.type !== "expense") {
        return false;
      }

      if (
        !Number.isFinite(item.amount) ||
        item.amount <= 0
      ) {
        return false;
      }

      const date = parseTransactionDate(
        item.date
      );

      if (!date) {
        return false;
      }

      return (
        date.getFullYear() ===
          today.getFullYear() &&
        date.getMonth() === today.getMonth()
      );
    });

  // ========================================
  // 8. AGRUPAMENTO SEGURO POR CATEGORIA
  // ========================================

  const expensesByCategory =
    new Map<string, number>();

  for (const item of currentMonthExpenses) {
    const previousAmount =
      expensesByCategory.get(
        item.category
      ) ?? 0;

    expensesByCategory.set(
      item.category,
      previousAmount + item.amount
    );
  }

  const largestCategory = [
    ...expensesByCategory.entries(),
  ].sort((a, b) => b[1] - a[1])[0];

  // ========================================
  // 9. CONCENTRAÇÃO DE GASTOS
  // ========================================

  if (
    largestCategory &&
    Number.isFinite(current.expenses) &&
    current.expenses > 0
  ) {
    const percentage =
      (largestCategory[1] /
        current.expenses) *
      100;

    if (
      Number.isFinite(percentage) &&
      percentage >
        CATEGORY_CONCENTRATION_THRESHOLD
    ) {
      alerts.push({
        id: `category-concentration-${monthKey}`,

        title: "Concentração de gastos",

        description:
          `${largestCategory[0]} representa ` +
          `${percentage.toFixed(1)}% ` +
          `das despesas deste mês.`,

        severity: "warning",
      });
    }
  }

  // ========================================
  // 10. ALERTAS DE ORÇAMENTO
  // ========================================

  const budgetProgress =
    calculateBudgetProgress(
      budgets,
      transactions,
      monthKey
    );

  for (const budget of budgetProgress) {
    if (
      !Number.isFinite(budget.percentage) ||
      !Number.isFinite(budget.remaining)
    ) {
      continue;
    }

    if (budget.status === "exceeded") {
      alerts.push({
        id: `budget-exceeded-${budget.id}`,

        title:
          `Limite ultrapassado: ${budget.category}`,

        description:
          `Você gastou ` +
          `${budget.percentage.toFixed(1)}% ` +
          `do orçamento de ${budget.category}. ` +
          `O limite foi ultrapassado em ` +
          `${Math.abs(
            budget.remaining
          ).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
          })}.`,

        severity: "danger",
      });
    } else if (budget.status === "warning") {
      alerts.push({
        id: `budget-warning-${budget.id}`,

        title:
          `Atenção ao orçamento: ${budget.category}`,

        description:
          `Você já utilizou ` +
          `${budget.percentage.toFixed(1)}% ` +
          `do orçamento de ${budget.category}.`,

        severity: "warning",
      });
    }
  }

  // ========================================
  // 11. AUSÊNCIA DE ALERTAS
  // ========================================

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
