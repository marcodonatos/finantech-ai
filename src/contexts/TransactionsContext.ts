
import { createContext } from "react";
import type { Transaction, Summary } from "../types";

export interface TransactionsContextType {
  transactions: Transaction[];
  summary: Summary;
  loading: boolean;
  error: string | null;

  addTransaction: (
    data: Omit<Transaction, "id">
  ) => Promise<void>;

  updateTransaction: (
    transaction: Transaction
  ) => Promise<void>;

  deleteTransaction: (id: string) => Promise<void>;

  refreshTransactions: () => Promise<void>;
}

export const TransactionsContext = createContext<
  TransactionsContextType | undefined
>(undefined);
