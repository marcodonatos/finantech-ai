
import type { Transaction } from "../types";

export interface FinancialInsight {
  id: string;
  title: string;
  description: string;
  type: "success" | "warning" | "info";
}

export function generateFinancialInsights(
  transactions: Transaction[]
): FinancialInsight[] {
  if (transactions.length === 0) {
    return [{
      id: "empty",
      title: "Comece sua análise financeira",
      description: "Cadastre receitas e despesas para receber insights.",
      type: "info",
    }];
  }

  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);

  const expenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);

  const insights: FinancialInsight[] = [];

  if (income > 0) {
    const savingsRate = ((income - expenses) / income) * 100;

    if (savingsRate >= 20) {
      insights.push({
        id: "savings",
        title: "Boa capacidade de economia",
        description: `Você economizou ${savingsRate.toFixed(1)}% da sua receita no período.`,
        type: "success",
      });
    } else if (savingsRate >= 0) {
      insights.push({
        id: "savings",
        title: "Oportunidade de economizar",
        description: `Sua taxa de economia é de ${savingsRate.toFixed(1)}%. Avalie seus gastos para aumentar sua reserva.`,
        type: "warning",
      });
    } else {
      insights.push({
        id: "negative",
        title: "Atenção ao orçamento",
        description: "Suas despesas superaram suas receitas no período.",
        type: "warning",
      });
    }
  } else if (expenses > 0) {
    insights.push({
      id: "income",
      title: "Receitas não identificadas",
      description: "Você possui despesas, mas nenhuma receita cadastrada neste período.",
      type: "warning",
    });
  }

  const expensesByCategory = transactions
    .filter((item) => item.type === "expense")
    .reduce<Record<string, number>>((acc, item) => {
      acc[item.category] =
        (acc[item.category] ?? 0) + item.amount;
      return acc;
    }, {});

  const largestCategory = Object.entries(expensesByCategory)
    .sort((a, b) => b[1] - a[1])[0];

  if (largestCategory && expenses > 0) {
    const percentage = (largestCategory[1] / expenses) * 100;

    insights.push({
      id: "category",
      title: "Categoria com maior gasto",
      description: `${largestCategory[0]} representa ${percentage.toFixed(1)}% das suas despesas.`,
      type: "info",
    });
  }

  return insights;
}
