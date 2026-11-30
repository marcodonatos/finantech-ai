
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  Investment,
  InvestmentInput,
} from "../types";

import { investmentService } from "../services/investmentService";
import { useAuth } from "./useAuth";

export function useInvestments() {
  const { user } = useAuth();
  const userId = user?.id;

  const [investments, setInvestments] =
    useState<Investment[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const requestVersion = useRef(0);
  const currentUserId = useRef(userId);
  currentUserId.current = userId;

  const loadInvestments = useCallback(async () => {
    const requestedUserId = userId;
    const version = ++requestVersion.current;

    if (!requestedUserId) {
      setInvestments([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await investmentService.list();

      if (
        version === requestVersion.current &&
        currentUserId.current === requestedUserId
      ) {
        setInvestments(data);
      }
    } catch (err) {
      if (
        version === requestVersion.current &&
        currentUserId.current === requestedUserId
      ) {
        setError(
          err instanceof Error
            ? err.message
            : "Erro ao carregar investimentos."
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
    void loadInvestments();

    return () => {
      requestVersion.current += 1;
    };
  }, [loadInvestments]);

  async function addInvestment(
    data: InvestmentInput
  ): Promise<void> {
    setError(null);

    try {
      const created = await investmentService.create(data);

      if (currentUserId.current !== userId) return;

      setInvestments((previous) => [
        created,
        ...previous,
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao cadastrar investimento."
      );
      throw err;
    }
  }

  async function updateInvestment(
    id: string,
    data: InvestmentInput
  ): Promise<void> {
    setError(null);

    try {
      const updated = await investmentService.update(
        id,
        data
      );

      if (currentUserId.current !== userId) return;

      setInvestments((previous) =>
        previous.map((investment) =>
          investment.id === id
            ? updated
            : investment
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao atualizar investimento."
      );
      throw err;
    }
  }

  async function deleteInvestment(
    id: string
  ): Promise<void> {
    setError(null);

    try {
      await investmentService.delete(id);

      if (currentUserId.current !== userId) return;

      setInvestments((previous) =>
        previous.filter(
          (investment) => investment.id !== id
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao excluir investimento."
      );
      throw err;
    }
  }

  return {
    investments,
    loading,
    error,
    loadInvestments,
    addInvestment,
    updateInvestment,
    deleteInvestment,
  };
}
