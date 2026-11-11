
import { useEffect, useState } from "react";

import {
  getMarketHistory,
  type IndicatorId,
  type MarketHistoryPoint,
} from "../services/marketService";

export function useMarketHistory(
  indicatorId: IndicatorId,
  months: number
) {
  const [history, setHistory] = useState<
    MarketHistoryPoint[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      setLoading(true);
      setError(null);
      setHistory([]);

      try {
        const data = await getMarketHistory(
          indicatorId,
          months
        );

        if (active) {
          setHistory(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Erro ao carregar histórico"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadHistory();

    return () => {
      active = false;
    };
  }, [indicatorId, months]);

  return { history, loading, error };
}
