
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { budgetService } from "../services/budgetService";
import { useAuth } from "./useAuth";

export interface Budget {
  id: string;
  category: string;
  limit: number;
  month: string;
}

export function useBudgets() {
  const { user } = useAuth();
  const userId = user?.id;

  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const requestVersion = useRef(0);
  const currentUserId = useRef(userId);
  currentUserId.current = userId;

  const loadBudgets = useCallback(async () => {
    const requestedUserId = userId;
    const version = ++requestVersion.current;

    if (!requestedUserId) {
      setBudgets([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await budgetService.list();

      if (
        version === requestVersion.current &&
        currentUserId.current === requestedUserId
      ) {
        setBudgets(data);
      }
    } catch (err) {
      if (
        version === requestVersion.current &&
        currentUserId.current === requestedUserId
      ) {
        setError(
          err instanceof Error
            ? err.message
            : "Erro ao carregar orçamentos."
        );
      }
    } finally {
      if (
        version === requestVersion.current &&
        currentUserId.current === requestedUserId
      ) {
        setLoading(false);
      }
    }
  }, [userId]);

  useEffect(() => {
    void loadBudgets();

    return () => {
      requestVersion.current += 1;
    };
  }, [loadBudgets]);

  async function saveBudget(
    category: string,
    limit: number,
    month: string
  ): Promise<void> {
    const normalizedCategory = category.trim();

    if (
      !normalizedCategory ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
      !Number.isFinite(limit) ||
      limit <= 0
    ) {
      throw new Error("Dados do orçamento inválidos.");
    }

    setError(null);

    try {
      const saved = await budgetService.save({
        category: normalizedCategory,
        limit,
        month,
      });

      if (currentUserId.current !== userId) return;

      setBudgets((previous) => [
        ...previous.filter(
          (budget) =>
            budget.id !== saved.id &&
            !(
              budget.category === saved.category &&
              budget.month === saved.month
            )
        ),
        saved,
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao salvar orçamento."
      );
      throw err;
    }
  }

  async function deleteBudget(id: string): Promise<void> {
    setError(null);

    try {
      await budgetService.delete(id);

      if (currentUserId.current !== userId) return;

      setBudgets((previous) =>
        previous.filter((budget) => budget.id !== id)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao excluir orçamento."
      );
      throw err;
    }
  }

  return {
    budgets,
    loading,
    error,
    loadBudgets,
    saveBudget,
    deleteBudget,
  };
}
