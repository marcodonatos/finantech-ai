
import { useContext } from "react";

import { TransactionsContext } from "../contexts/TransactionsContext";

export function useTransactions() {
  const context = useContext(TransactionsContext);

  if (!context) {
    throw new Error(
      "useTransactions deve ser utilizado dentro de TransactionsProvider"
    );
  }

  return context;
}
