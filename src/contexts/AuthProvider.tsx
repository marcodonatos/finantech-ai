import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";

import { AuthContext } from "./AuthContext";

import {
  authService,
  AuthServiceError,
  type AuthUser,
  type TermsAcceptance,
} from "../services/authService";

import {
  getTermsStatus,
  acceptTerms,
  type TermsStatus,
} from "../services/termsService";

import { TERMS_VERSION } from "../config/terms";

import {
  setSessionToken,
  clearSessionToken,
  getSessionSnapshot,
  isCurrentSession,
  subscribeToSessionExpired,
} from "../utils/authSession";

// ==========================================
// 1. TIPAGEM
// ==========================================

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  // ========================================
  // 2. ESTADOS DE AUTENTICAÇÃO
  // ========================================

  const [user, setUser] =
    useState<AuthUser | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [authRevision, setAuthRevision] =
    useState(0);

  // ========================================
  // 3. ESTADOS DOS TERMOS DE USO
  // ========================================

  const [termsStatus, setTermsStatus] =
    useState<TermsStatus | null>(null);

  const [termsLoading, setTermsLoading] =
    useState(false);

  const [termsError, setTermsError] =
    useState<string | null>(null);

  const termsRequestRef = useRef(0);

  const sessionVersionRef = useRef(0);

  const acceptingTermsRef = useRef(false);
  const mountedRef = useRef(false);
  const authRequestRef = useRef<AbortController | null>(null);
  const restoreRequestRef = useRef<AbortController | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  const cancelAuthRequests = useCallback(() => {
    sessionVersionRef.current += 1;
    const auth = authRequestRef.current;
    const restore = restoreRequestRef.current;
    authRequestRef.current = null;
    restoreRequestRef.current = null;
    auth?.abort();
    restore?.abort();
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelAuthRequests();
      termsRequestRef.current += 1;
      acceptingTermsRef.current = false;
    };
  }, [cancelAuthRequests]);

  // ========================================
  // 4. LIMPAR ESTADOS DOS TERMOS
  // ========================================

  const clearTermsState = useCallback(() => {
    termsRequestRef.current += 1;

    acceptingTermsRef.current = false;

    setTermsStatus(null);
    setTermsLoading(false);
    setTermsError(null);
  }, []);

  // ========================================
  // 5. ENCERRAR SESSÃO
  // ========================================

  const logout = useCallback((): void => {
    cancelAuthRequests();
    setRestoreError(null);

    try {
      // Remover o token, invalidar a geração
      // e cancelar as requisições pendentes.

      clearSessionToken();
    } catch {
      console.warn(
        "[Autenticação] Não foi possível limpar o armazenamento da sessão."
      );
    } finally {
      clearTermsState();

      setUser(null);
      setLoading(false);
    }
  }, [clearTermsState, cancelAuthRequests]);

  // ========================================
  // 6. MONITORAR EXPIRAÇÃO DA SESSÃO
  // ========================================

  useEffect(() => {
    return subscribeToSessionExpired(
      logout
    );
  }, [logout]);

  // ========================================
  // 7. CONSULTAR STATUS DOS TERMOS
  // ========================================

  const refreshTermsStatus = useCallback(
    async (): Promise<void> => {
      if (!mountedRef.current || acceptingTermsRef.current) {
        return;
      }

      const session = getSessionSnapshot();

      if (!session) {
        clearTermsState();
        return;
      }

      const requestId =
        ++termsRequestRef.current;

      const isCurrentRequest = () =>
        mountedRef.current &&
        requestId === termsRequestRef.current &&
        isCurrentSession(session);

      setTermsLoading(true);
      setTermsError(null);
      setTermsStatus(null);

      try {
        const status = await getTermsStatus();

        if (!isCurrentRequest()) return;

        setTermsStatus(status);

        if (
          status.currentVersion !== TERMS_VERSION
        ) {
          setTermsError(
            "Uma nova versão dos Termos de Uso está disponível. Atualize a página para consultar o documento vigente."
          );
        }
      } catch (error) {
        if (!isCurrentRequest()) return;

        setTermsStatus(null);

        setTermsError(
          error instanceof Error
            ? error.message
            : "Não foi possível consultar os Termos de Uso."
        );
      } finally {
        if (isCurrentRequest()) {
          setTermsLoading(false);
        }
      }
    },
    [clearTermsState]
  );

  // ========================================
  // 8. RESTAURAR SESSÃO
  // ========================================

  useEffect(() => {
    const controller = new AbortController();
    restoreRequestRef.current = controller;
    const sessionVersion = sessionVersionRef.current;
    const session = getSessionSnapshot();
    const isCurrentRestore = () =>
      mountedRef.current &&
      !controller.signal.aborted &&
      restoreRequestRef.current === controller &&
      sessionVersion === sessionVersionRef.current &&
      session !== null && isCurrentSession(session);

    async function restoreSession() {
      if (!session) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setRestoreError(null);
      try {
        const { user: authenticatedUser } = await authService.me(
          session.token, controller.signal
        );
        if (!isCurrentRestore()) return;
        clearTermsState();
        setTermsLoading(true);
        setUser(authenticatedUser);
        setAuthRevision(current => current + 1);
      } catch (error) {
        if (!isCurrentRestore()) return;
        if (error instanceof AuthServiceError && error.status === 401) {
          logout();
          return;
        }
        // Falha fechada: manter o token, mas não liberar dados.
        setUser(null);
        clearTermsState();
        setRestoreError("Não foi possível validar sua sessão. Tente novamente ou encerre a sessão.");
      } finally {
        if (isCurrentRestore()) setLoading(false);
      }
    }
    void restoreSession();
    return () => {
      if (restoreRequestRef.current === controller) {
        restoreRequestRef.current = null;
      }
      controller.abort();
    };
  }, [logout, clearTermsState, restoreAttempt]);

  // ========================================
  // 9. CONSULTAR TERMOS APÓS AUTENTICAÇÃO
  // ========================================

  const userId = user?.id;

  useEffect(() => {
    if (!userId) {
      clearTermsState();
      return;
    }

    void refreshTermsStatus();

    return () => {
      termsRequestRef.current += 1;
    };
  }, [
    userId,
    authRevision,
    refreshTermsStatus,
    clearTermsState,
  ]);

  // ========================================
  // 10. FINALIZAR AUTENTICAÇÃO
  // ========================================

  function completeAuthentication(
    token: string,
    authenticatedUser: AuthUser
  ): void {
    // Armazenar o token, renovar a geração
    // e cancelar requisições anteriores.

    setSessionToken(token);
    setRestoreError(null);

    clearTermsState();

    setTermsLoading(true);

    setUser(authenticatedUser);

    setAuthRevision(
      (current) => current + 1
    );

    setLoading(false);
  }

  // ========================================
  // 11. LOGIN
  // ========================================

  async function runAuthentication(
    request: (signal: AbortSignal) => Promise<{ token: string; user: AuthUser }>
  ): Promise<void> {
    const cancelled = () => new DOMException("Operação de autenticação cancelada.", "AbortError");
    if (!mountedRef.current) throw cancelled();
    cancelAuthRequests();
    const controller = new AbortController();
    authRequestRef.current = controller;
    const version = sessionVersionRef.current;
    const isCurrent = () => mountedRef.current &&
      version === sessionVersionRef.current &&
      authRequestRef.current === controller && !controller.signal.aborted;
    try {
      const response = await request(controller.signal);
      if (!isCurrent()) throw cancelled();
      completeAuthentication(response.token, response.user);
    } catch (error) {
      if (!isCurrent()) throw cancelled();
      if (!user) logout();
      throw error;
    } finally {
      if (isCurrent()) {
        authRequestRef.current = null;
        setLoading(false);
      }
    }
  }

  async function login(email: string, password: string): Promise<void> {
    return runAuthentication(signal => authService.login(email, password, signal));
  }

  // ========================================
  // 12. CADASTRO
  // ========================================

  async function register(
    name: string, email: string, password: string, terms: TermsAcceptance
  ): Promise<void> {
    return runAuthentication(signal => authService.register(name, email, password, terms, signal));
  }

  // ========================================
  // 13. ACEITAR TERMOS DE USO
  // ========================================

  async function acceptCurrentTerms(
    version: string
  ): Promise<void> {
    const session = getSessionSnapshot();

    if (!mountedRef.current || !user || !session) {
      throw new Error(
        "Sua sessão expirou. Faça login novamente."
      );
    }

    if (acceptingTermsRef.current) {
      return;
    }

    if (
      termsLoading ||
      !termsStatus ||
      version !== TERMS_VERSION ||
      version !== termsStatus.currentVersion
    ) {
      throw new Error(
        "Não foi possível validar a versão apresentada dos Termos de Uso."
      );
    }

    acceptingTermsRef.current = true;

    const requestId =
      ++termsRequestRef.current;

    const isCurrentRequest = () =>
      mountedRef.current &&
      requestId === termsRequestRef.current &&
      isCurrentSession(session);

    setTermsLoading(true);
    setTermsError(null);

    try {
      const status = await acceptTerms(version);

      if (!isCurrentRequest()) return;

      setTermsStatus(status);

      setUser((currentUser) => {
        if (
          !currentUser ||
          !isCurrentSession(session)
        ) {
          return currentUser;
        }

        return {
          ...currentUser,
          termsAccepted: status.accepted,
          termsAcceptedAt: status.acceptedAt,
          termsAcceptedVersion:
            status.acceptedVersion,
        };
      });
    } catch (error) {
      if (!isCurrentRequest()) return;

      setTermsStatus(null);

      setTermsError(
        error instanceof Error
          ? error.message
          : "Não foi possível registrar o aceite."
      );

      throw error;
    } finally {
      if (isCurrentRequest()) {
        acceptingTermsRef.current = false;
        setTermsLoading(false);
      }
    }
  }

  // ========================================
  // 14. DISPONIBILIZAR CONTEXTO
  // ========================================

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,

        termsStatus,
        termsLoading,
        termsError,
        refreshTermsStatus,
        acceptCurrentTerms,
      }}
    >
      {restoreError ? (
        <main className="grid min-h-dvh place-items-center bg-slate-50 p-6">
          <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h1 className="text-xl font-semibold text-slate-900">Validar sessão</h1>
            <p role="alert" className="mt-3 text-sm text-slate-600">{restoreError}</p>
            <button type="button" className="mt-5 w-full rounded-lg bg-blue-600 p-3 text-white" onClick={() => {
              setLoading(true);
              setRestoreError(null);
              setRestoreAttempt(current => current + 1);
            }}>Tentar novamente</button>
            <button type="button" className="mt-3 w-full rounded-lg border border-slate-300 p-3" onClick={logout}>Encerrar sessão</button>
          </section>
        </main>
      ) : children}
    </AuthContext.Provider>
  );
}
