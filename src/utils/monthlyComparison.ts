
import type { Transaction } from "../types";

interface MonthlyTotals {
  income: number;
  expenses: number;
  balance: number;
}

export interface MonthlyComparison {
  current: MonthlyTotals;
  previous: MonthlyTotals;
  incomeChange: number | null;
  expensesChange: number | null;
  balanceDifference: number;
}

function parseTransactionDate(value: string): Date | null {
  // Aceita datas no formato DD/MM/AAAA.
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);

  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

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

function calculateMonth(
  transactions: Transaction[],
  year: number,
  month: number
): MonthlyTotals {
  const monthlyTransactions = transactions.filter((item) => {
    const date = parseTransactionDate(item.date);

    return (
      date !== null &&
      date.getFullYear() === year &&
      date.getMonth() === month
    );
  });

  const income = monthlyTransactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);

  const expenses = monthlyTransactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);

  return {
    income,
    expenses,
    balance: income - expenses,
  };
}

function percentageChange(
  current: number,
  previous: number
): number | null {
  if (previous === 0) return null;

  return ((current - previous) / previous) * 100;
}

export function calculateMonthlyComparison(
  transactions: Transaction[],
  referenceDate = new Date()
): MonthlyComparison {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();

  const previousDate = new Date(year, month - 1, 1);

  const current = calculateMonth(transactions, year, month);

  const previous = calculateMonth(
    transactions,
    previousDate.getFullYear(),
    previousDate.getMonth()
  );

  return {
    current,
    previous,
    incomeChange: percentageChange(
      current.income,
      previous.income
    ),
    expensesChange: percentageChange(
      current.expenses,
      previous.expenses
    ),
    balanceDifference: current.balance - previous.balance,
  };
}
