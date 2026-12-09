
import {
  useEffect,
  useMemo,
  useState,
  useContext,
} from "react";

import type { Transaction } from "../types";

import { AuthContext } from "../contexts/AuthContext";

import { generateFinancialAlerts } from "../utils/financialAlerts";

import type { Budget } from "./useBudgets";

// ==========================================
// 1. CONFIGURAÇÃO DO ARMAZENAMENTO
// ==========================================

const STORAGE_PREFIX =
  "finantech-read-notifications";

const MAX_READ_IDS = 500;

const MAX_ID_LENGTH = 200;

const MAX_STORAGE_LENGTH = 128 * 1024;

interface ReadState {
  storageKey: string | null;
  ids: string[];
}

// ==========================================
// 2. VALIDAR IDENTIFICADORES
// ==========================================

function normalizeReadIds(
  value: unknown
): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const validIds = value.filter(
    (id): id is string =>
      typeof id === "string" &&
      id.length > 0 &&
      id.length <= MAX_ID_LENGTH
  );

  return [...new Set(validIds)].slice(
    -MAX_READ_IDS
  );
}

// ==========================================
// 3. CARREGAR NOTIFICAÇÕES LIDAS
// ==========================================

function loadReadIds(
  storageKey: string | null
): string[] {
  if (!storageKey) {
    return [];
  }

  try {
    const saved =
      localStorage.getItem(storageKey);

    if (
      !saved ||
      saved.length > MAX_STORAGE_LENGTH
    ) {
      return [];
    }

    const parsed: unknown =
      JSON.parse(saved);

    return normalizeReadIds(parsed);
  } catch {
    return [];
  }
}

// ==========================================
// 4. HOOK DE NOTIFICAÇÕES
// ==========================================

export function useNotifications(
  transactions: Transaction[],
  budgets: Budget[] = []
) {
  const auth = useContext(AuthContext);

  const userId = auth?.user?.id;

  const storageKey = userId
    ? `${STORAGE_PREFIX}:${userId}`
    : null;

  // ========================================
  // 5. ESTADO VINCULADO AO USUÁRIO
  // ========================================

  const [readState, setReadState] =
    useState<ReadState>(() => ({
      storageKey,
      ids: loadReadIds(storageKey),
    }));

  const readIds =
    readState.storageKey === storageKey
      ? readState.ids
      : [];

  // ========================================
  // 6. LIMPAR CHAVE GLOBAL ANTIGA
  // ========================================

  useEffect(() => {
    try {
      localStorage.removeItem(
        STORAGE_PREFIX
      );
    } catch {
      // O armazenamento pode estar indisponível.
    }
  }, []);

  // ========================================
  // 7. SINCRONIZAR TROCA DE USUÁRIO
  // ========================================

  useEffect(() => {
    setReadState({
      storageKey,
      ids: loadReadIds(storageKey),
    });
  }, [storageKey]);

  // ========================================
  // 8. GERAR NOTIFICAÇÕES FINANCEIRAS
  // ========================================

  const notifications = useMemo(() => {
    if (!userId) {
      return [];
    }

    const alerts = generateFinancialAlerts(
      transactions,
      budgets
    );

    const readSet = new Set(readIds);

    return alerts.map((alert) => ({
      ...alert,
      read: readSet.has(alert.id),
    }));
  }, [
    transactions,
    budgets,
    readIds,
    userId,
  ]);

  // ========================================
  // 9. CONTAR NOTIFICAÇÕES NÃO LIDAS
  // ========================================

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  // ========================================
  // 10. PERSISTIR ESTADO DE LEITURA
  // ========================================

  useEffect(() => {
    if (
      !storageKey ||
      readState.storageKey !== storageKey
    ) {
      return;
    }

    try {
      const serialized = JSON.stringify(
        normalizeReadIds(readState.ids)
      );

      if (
        serialized.length <= MAX_STORAGE_LENGTH
      ) {
        localStorage.setItem(
          storageKey,
          serialized
        );
      }
    } catch {
      // Mantém as notificações funcionando
      // mesmo sem armazenamento disponível.
    }
  }, [storageKey, readState]);

  // ========================================
  // 11. MARCAR NOTIFICAÇÃO COMO LIDA
  // ========================================

  function markAsRead(id: string): void {
    if (
      !storageKey ||
      !notifications.some(
        (notification) =>
          notification.id === id
      )
    ) {
      return;
    }

    setReadState((previous) => {
      if (
        previous.storageKey !== storageKey
      ) {
        return previous;
      }

      if (previous.ids.includes(id)) {
        return previous;
      }

      return {
        storageKey,
        ids: normalizeReadIds([
          ...previous.ids,
          id,
        ]),
      };
    });
  }

  // ========================================
  // 12. MARCAR TODAS COMO LIDAS
  // ========================================

  function markAllAsRead(): void {
    if (!storageKey) {
      return;
    }

    setReadState((previous) => {
      if (
        previous.storageKey !== storageKey
      ) {
        return previous;
      }

      return {
        storageKey,
        ids: normalizeReadIds([
          ...previous.ids,
          ...notifications.map(
            (notification) =>
              notification.id
          ),
        ]),
      };
    });
  }

  // ========================================
  // 13. DISPONIBILIZAR NOTIFICAÇÕES
  // ========================================

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
  };
}
