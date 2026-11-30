
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  FinancialGoal,
  GoalInput,
} from "../types";

import { goalService } from "../services/goalService";
import { useAuth } from "./useAuth";

export function useGoals() {
  // Hooks sempre no nível principal
  const { user } = useAuth();
  const userId = user?.id;

  const [goals, setGoals] = useState<FinancialGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const requestVersion = useRef(0);
  const currentUserId = useRef(userId);
  currentUserId.current = userId;

  const loadGoals = useCallback(async () => {
    const requestedUserId = userId;
    const version = ++requestVersion.current;

    if (!requestedUserId) {
      setGoals([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await goalService.list();

      if (
        version === requestVersion.current &&
        currentUserId.current === requestedUserId
      ) {
        setGoals(data);
      }
    } catch (err) {
      if (
        version === requestVersion.current &&
        currentUserId.current === requestedUserId
      ) {
        setError(
          err instanceof Error
            ? err.message
            : "Erro ao carregar metas."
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
    void loadGoals();

    return () => {
      requestVersion.current += 1;
    };
  }, [loadGoals]);

  async function addGoal(data: GoalInput) {
    setError(null);

    try {
      const created = await goalService.create(data);

      if (currentUserId.current === userId) {
        setGoals((previous) => [created, ...previous]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao cadastrar meta."
      );
      throw err;
    }
  }

  async function updateGoal(id: string, data: GoalInput) {
    setError(null);

    try {
      const updated = await goalService.update(id, data);

      if (currentUserId.current === userId) {
        setGoals((previous) =>
          previous.map((goal) =>
            goal.id === id ? updated : goal
          )
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao atualizar meta."
      );
      throw err;
    }
  }

  async function deleteGoal(id: string) {
    setError(null);

    try {
      await goalService.delete(id);

      if (currentUserId.current === userId) {
        setGoals((previous) =>
          previous.filter((goal) => goal.id !== id)
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao excluir meta."
      );
      throw err;
    }
  }

  async function contributeToGoal(id: string, amount: number) {
    setError(null);

    try {
      const updated = await goalService.contribute(id, amount);

      if (currentUserId.current === userId) {
        setGoals((previous) =>
          previous.map((goal) =>
            goal.id === id ? updated : goal
          )
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao registrar contribuição."
      );
      throw err;
    }
  }

  return {
    goals,
    loading,
    error,
    loadGoals,
    addGoal,
    updateGoal,
    deleteGoal,
    contributeToGoal,
  };
}
