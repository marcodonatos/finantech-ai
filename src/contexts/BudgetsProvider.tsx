
import type { ReactNode } from "react";

import { BudgetsContext } from "./BudgetsContext";
import { useBudgets } from "../hooks/useBudgets";

interface Props {
  children: ReactNode;
}

export function BudgetsProvider({ children }: Props) {
  const {
    budgets,
    loading,
    error,
    loadBudgets,
    saveBudget,
    deleteBudget,
  } = useBudgets();

  return (
    <BudgetsContext.Provider
      value={{
        budgets,
        loading,
        error,
        loadBudgets,
        saveBudget,
        deleteBudget,
      }}
    >
      {children}
    </BudgetsContext.Provider>
  );
}
