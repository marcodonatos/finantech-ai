
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { Transaction } from "../types";
import { useAuth } from "../hooks/useAuth";
import { transactionService } from "../services/transactionService";
import { TransactionsContext } from "./TransactionsContext";

interface TransactionsProviderProps {
  children: ReactNode;
}

export function TransactionsProvider({
  children,
}: TransactionsProviderProps) {
  const { user } = useAuth();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshTransactions = useCallback(async () => {
    if (!user) {
      setTransactions([]);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await transactionService.list();
      setTransactions(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao carregar movimentações."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refreshTransactions();
  }, [refreshTransactions]);

  async function addTransaction(
    data: Omit<Transaction, "id">
  ) {
    setError(null);

    try {
      const created = await transactionService.create(data);

      setTransactions((previous) => [
        created,
        ...previous,
      ]);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Erro ao cadastrar movimentação.";

      setError(message);
      throw err;
    }
  }

  async function updateTransaction(updated: Transaction) {
    setError(null);

    try {
      const saved = await transactionService.update(updated);

      setTransactions((previous) =>
        previous.map((transaction) =>
          transaction.id === saved.id
            ? saved
            : transaction
        )
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Erro ao atualizar movimentação.";

      setError(message);
      throw err;
    }
  }

  async function deleteTransaction(id: string) {
    setError(null);

    try {
      await transactionService.remove(id);

      setTransactions((previous) =>
        previous.filter(
          (transaction) => transaction.id !== id
        )
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Erro ao excluir movimentação.";

      setError(message);
      throw err;
    }
  }

  const summary = useMemo(() => {
    const income = transactions
      .filter((transaction) => transaction.type === "income")
      .reduce(
        (total, transaction) => total + transaction.amount,
        0
      );

    const expenses = transactions
      .filter((transaction) => transaction.type === "expense")
      .reduce(
        (total, transaction) => total + transaction.amount,
        0
      );

    const balance = income - expenses;

    return {
      income,
      expenses,
      balance,
      savingsRate:
        income > 0 ? (balance / income) * 100 : 0,
    };
  }, [transactions]);

  return (
    <TransactionsContext.Provider
      value={{
        transactions,
        summary,
        loading,
        error,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        refreshTransactions,
      }}
    >
      {children}
    </TransactionsContext.Provider>
  );
}
