
import { useCallback, useEffect, useState } from "react";

import {
  getMarketIndicators,
  type MarketIndicator,
} from "../services/marketService";

export function useMarketIndicators() {
  const [indicators, setIndicators] = useState<MarketIndicator[]>([]);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setErrors([]);

    try {
      const result = await getMarketIndicators();

      setIndicators(result.indicators);
      setErrors(result.errors);
    } catch (error) {
      console.error(
        "[Mercado] Erro ao atualizar indicadores.",
        {
          name:
            error instanceof Error
              ? error.name
              : "UnknownError",
        }
      );

      setErrors([
        "Não foi possível consultar os indicadores",
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    indicators,
    loading,
    errors,
    refresh,
  };
}
