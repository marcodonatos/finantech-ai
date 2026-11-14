
import { type ReactNode } from "react";
import { BudgetsContext } from "./BudgetsContext";
import { useBudgets } from "../hooks/useBudgets";

interface Props {
  children: ReactNode;
}

export function BudgetsProvider({ children }: Props) {
  const { budgets, saveBudget, deleteBudget } = useBudgets();

  return (
    <BudgetsContext.Provider
      value={{ budgets, saveBudget, deleteBudget }}
    >
      {children}
    </BudgetsContext.Provider>
  );
}
