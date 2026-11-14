
import { createContext } from "react";
import type { Budget } from "../hooks/useBudgets";

export interface BudgetsContextType {
  budgets: Budget[];
  saveBudget: (
    category: string,
    limit: number,
    month: string
  ) => void;
  deleteBudget: (id: string) => void;
}

export const BudgetsContext =
  createContext<BudgetsContextType | undefined>(undefined);
