
import { createContext } from "react";
import type { Budget } from "../hooks/useBudgets";

export interface BudgetsContextType {
  budgets: Budget[];
  loading: boolean;
  error: string | null;

  loadBudgets: () => Promise<void>;

  saveBudget: (
    category: string,
    limit: number,
    month: string
  ) => Promise<void>;

  deleteBudget: (id: string) => Promise<void>;
}

export const BudgetsContext =
  createContext<BudgetsContextType | undefined>(
    undefined
  );
