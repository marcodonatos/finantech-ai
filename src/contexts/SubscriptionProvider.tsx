
import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from "react";

import {
  SubscriptionContext,
  type SubscriptionContextType,
} from "./SubscriptionContext";

import {
  getSubscription,
} from "../services/subscriptionService";

import {
  getSessionSnapshot,
  isCurrentSession,
} from "../utils/authSession";

import type {
  Subscription,
  SubscriptionFeature,
} from "../types/subscription";

interface SubscriptionProviderProps {
  children: ReactNode;
}

export function SubscriptionProvider({
  children,
}: SubscriptionProviderProps) {
  // ========================================
  // 1. ESTADOS
  // ========================================

  const [subscription, setSubscription] =
    useState<Subscription | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  // ========================================
  // 2. CONTROLE DE REQUISIÇÕES
  // ========================================

  const mountedRef = useRef(false);

  const requestIdRef = useRef(0);

  const requestControllerRef =
    useRef<AbortController | null>(null);

  // ========================================
  // 3. ATUALIZAR ASSINATURA
  // ========================================

  const refreshSubscription = useCallback(
    async (): Promise<void> => {
      if (!mountedRef.current) {
        return;
      }

      const requestId =
        ++requestIdRef.current;

      requestControllerRef.current?.abort();

      requestControllerRef.current = null;

      const session = getSessionSnapshot();

      if (!session) {
        setSubscription(null);
        setLoading(false);

        setError(
          "Sua sessão expirou. Faça login novamente."
        );

        return;
      }

      const controller =
        new AbortController();

      requestControllerRef.current =
        controller;

      const canUpdate = (): boolean => {
        return (
          mountedRef.current &&

          requestId ===
            requestIdRef.current &&

          !controller.signal.aborted &&

          isCurrentSession(session)
        );
      };

      setLoading(true);
      setError(null);

      // Não manter permissões antigas
      // durante uma nova verificação.

      setSubscription(null);

      try {
        const data = await getSubscription(
          controller.signal
        );

        if (!canUpdate()) {
          return;
        }

        setSubscription(data);

      } catch (requestError) {
        if (!canUpdate()) {
          return;
        }

        setSubscription(null);

        setError(
          requestError instanceof Error
            ? requestError.message
            : "Não foi possível consultar sua assinatura."
        );

      } finally {
        if (canUpdate()) {
          setLoading(false);
        }

        if (
          requestControllerRef.current ===
          controller
        ) {
          requestControllerRef.current = null;
        }
      }
    },
    []
  );

  // ========================================
  // 4. CARREGAMENTO E LIMPEZA
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    void refreshSubscription();

    return () => {
      mountedRef.current = false;

      requestIdRef.current += 1;

      requestControllerRef.current?.abort();

      requestControllerRef.current = null;
    };
  }, [refreshSubscription]);

  // ========================================
  // 5. ATUALIZAR AO RETORNAR À JANELA
  // ========================================

  useEffect(() => {
    const handleFocus = () => {
      if (!requestControllerRef.current) {
        void refreshSubscription();
      }
    };

    window.addEventListener(
      "focus",
      handleFocus
    );

    return () => {
      window.removeEventListener(
        "focus",
        handleFocus
      );
    };
  }, [refreshSubscription]);

  // ========================================
  // 6. ATUALIZAR AO EXPIRAR O PERÍODO
  // ========================================

  useEffect(() => {
    if (
      !subscription?.isPremium ||
      !subscription.currentPeriodEnd
    ) {
      return;
    }

    const expiration = Date.parse(
      subscription.currentPeriodEnd
    );

    const remaining =
      expiration - Date.now();

    if (!Number.isFinite(remaining)) {
      return;
    }

    // Limite seguro de temporizadores.
    const maxDelay = 2_147_000_000;

    const timeout = window.setTimeout(
      () => {
        void refreshSubscription();
      },
      Math.min(
        Math.max(remaining, 1000),
        maxDelay
      )
    );

    return () => {
      window.clearTimeout(timeout);
    };
  }, [subscription, refreshSubscription]);

  // ========================================
  // 7. VERIFICAR PERMISSÕES VISUAIS
  // ========================================

  const hasFeature = useCallback(
    (feature: SubscriptionFeature): boolean => {
      if (
        loading ||
        error ||
        !subscription ||
        !getSessionSnapshot()
      ) {
        return false;
      }

      return (
        subscription.features[feature] === true
      );
    },
    [subscription, loading, error]
  );

  // ========================================
  // 8. VALOR DO CONTEXTO
  // ========================================

  const value =
    useMemo<SubscriptionContextType>(
      () => ({
        subscription,

        plan:
          subscription?.plan ?? null,

        isPremium:
          !loading &&
          !error &&
          subscription?.isPremium === true,

        loading,
        error,
        refreshSubscription,
        hasFeature,
      }),
      [
        subscription,
        loading,
        error,
        refreshSubscription,
        hasFeature,
      ]
    );

  // ========================================
  // 9. PROVIDER
  // ========================================

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
}

