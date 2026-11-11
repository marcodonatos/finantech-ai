
import { createContext } from "react";
import type { Transaction } from "../types";

export interface FinancialSummary {
  income: number;
  expenses: number;
  balance: number;
  savingsRate: number;
}

export interface TransactionsContextType {
  transactions: Transaction[];
  summary: FinancialSummary;

  addTransaction: (
    data: Omit<Transaction, "id">
  ) => void;

  updateTransaction: (
    updated: Transaction
  ) => void;

  deleteTransaction: (
    id: number
  ) => void;
}

export const TransactionsContext =
  createContext<TransactionsContextType | undefined>(
    undefined
  );
