
import { useEffect, useState } from "react";

export interface Budget {
  id: string;
  category: string;
  limit: number;
  month: string;
}

const STORAGE_KEY = "finantech-budgets";

function loadBudgets(): Budget[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is Budget =>
        typeof item === "object" &&
        item !== null &&
        typeof item.id === "string" &&
        typeof item.category === "string" &&
        typeof item.month === "string" &&
        typeof item.limit === "number" &&
        Number.isFinite(item.limit) &&
        item.limit > 0
    );
  } catch {
    return [];
  }
}

export function useBudgets() {
  const [budgets, setBudgets] = useState<Budget[]>(loadBudgets);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(budgets)
    );
  }, [budgets]);

  function saveBudget(
    category: string,
    limit: number,
    month: string
  ) {
    if (
      !category.trim() ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
      !Number.isFinite(limit) ||
      limit <= 0
    ) {
      return;
    }

    const id = `${month}:${category.trim().toLowerCase()}`;

    setBudgets((previous) => {
      const updated = previous.filter(
        (budget) => budget.id !== id
      );

      return [
        ...updated,
        {
          id,
          category: category.trim(),
          limit,
          month,
        },
      ];
    });
  }

  function deleteBudget(id: string) {
    setBudgets((previous) =>
      previous.filter((budget) => budget.id !== id)
    );
  }

  return {
    budgets,
    saveBudget,
    deleteBudget,
  };
}
