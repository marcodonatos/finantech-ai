
import { useContext } from "react";
import { BudgetsContext } from "../contexts/BudgetsContext";

export function useBudgetContext() {
  const context = useContext(BudgetsContext);

  if (!context) {
    throw new Error(
      "useBudgetContext deve ser usado dentro de BudgetsProvider"
    );
  }

  return context;
}
