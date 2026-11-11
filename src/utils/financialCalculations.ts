
import type { Transaction } from "../types";

export interface FinancialSummary {
  income: number;
  expenses: number;
  balance: number;
  savingsRate: number;
}

export function calculateFinancialSummary(
  transactions: Transaction[]
): FinancialSummary {
  const income = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);

  const expenses = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);

  const balance = income - expenses;

  const savingsRate =
    income > 0 ? (balance / income) * 100 : 0;

  return {
    income,
    expenses,
    balance,
    savingsRate,
  };
}
