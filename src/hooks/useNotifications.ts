
import { useEffect, useMemo, useState } from "react";

import type { Transaction } from "../types";
import { generateFinancialAlerts } from "../utils/financialAlerts";
import type { Budget } from "./useBudgets";

const STORAGE_KEY = "finantech-read-notifications";

function loadReadIds(): string[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

export function useNotifications(
  transactions: Transaction[],
  budgets: Budget[] = []
) {
  const [readIds, setReadIds] = useState<string[]>(loadReadIds);

  const notifications = useMemo(() => {
    const alerts = generateFinancialAlerts(transactions, budgets);

    return alerts.map((alert) => ({
        ...alert,
        read: readIds.includes(alert.id),
      }));
  }, [transactions, budgets, readIds]);

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(readIds));
  }, [readIds]);

  function markAsRead(id: string) {
    setReadIds((previous) =>
      previous.includes(id) ? previous : [...previous, id]
    );
  }

  function markAllAsRead() {
    setReadIds((previous) => [
      ...new Set([
        ...previous,
        ...notifications.map((notification) => notification.id),
      ]),
    ]);
  }

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
  };
}
