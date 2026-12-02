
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
  type AuthUser,
  type TermsAcceptance,
} from "../services/authService";

import {
  getTermsStatus,
  acceptTerms,
  type TermsStatus,
} from "../services/termsService";

import { TERMS_VERSION } from "../config/terms";

const TOKEN_KEY = "finantech-auth-token";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  // ==========================================
  // 1. ESTADOS DE AUTENTICAÇÃO
  // ==========================================

  const [user, setUser] =
    useState<AuthUser | null>(null);

  const [loading, setLoading] =
    useState(true);

  // ==========================================
  // 2. ESTADOS DOS TERMOS DE USO
  // ==========================================

  const [termsStatus, setTermsStatus] =
    useState<TermsStatus | null>(null);

  const [termsLoading, setTermsLoading] =
    useState(false);

  const [termsError, setTermsError] =
    useState<string | null>(null);

  const termsRequestRef = useRef(0);

  const sessionVersionRef = useRef(0);

  const acceptingTermsRef = useRef(false);

  // ==========================================
  // 3. LIMPAR ESTADOS DOS TERMOS
  // ==========================================

  const clearTermsState = useCallback(() => {
    termsRequestRef.current += 1;

    acceptingTermsRef.current = false;

    setTermsStatus(null);
    setTermsLoading(false);
    setTermsError(null);
  }, []);

  // ==========================================
  // 4. CONSULTAR STATUS DOS TERMOS
  // ==========================================

  const refreshTermsStatus = useCallback(
    async (): Promise<void> => {
      if (acceptingTermsRef.current) return;

      const token =
        sessionStorage.getItem(TOKEN_KEY);

      if (!token) {
        clearTermsState();
        return;
      }

      const requestId =
        ++termsRequestRef.current;

      const sessionVersion =
        sessionVersionRef.current;

      const isCurrentRequest = () =>
        requestId === termsRequestRef.current &&
        sessionVersion === sessionVersionRef.current &&
        sessionStorage.getItem(TOKEN_KEY) === token;

      setTermsLoading(true);
      setTermsError(null);
      setTermsStatus(null);

      try {
        const status = await getTermsStatus();

        if (!isCurrentRequest()) return;

        setTermsStatus(status);

        if (status.currentVersion !== TERMS_VERSION) {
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

  // ==========================================
  // 5. RESTAURAR SESSÃO
  // ==========================================

  useEffect(() => {
    let active = true;

    const sessionVersion =
      sessionVersionRef.current;

    async function restoreSession() {
      const token =
        sessionStorage.getItem(TOKEN_KEY);

      if (!token) {
        if (active) {
          setLoading(false);
        }

        return;
      }

      const isCurrentSession = () =>
        active &&
        sessionVersion === sessionVersionRef.current &&
        sessionStorage.getItem(TOKEN_KEY) === token;

      try {
        const { user: authenticatedUser } =
          await authService.me(token);

        if (!isCurrentSession()) return;

        setUser(authenticatedUser);
      } catch {
        if (!isCurrentSession()) return;

        sessionStorage.removeItem(TOKEN_KEY);

        setUser(null);
        clearTermsState();
      } finally {
        if (
          active &&
          sessionVersion === sessionVersionRef.current
        ) {
          setLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, [clearTermsState]);

  // ==========================================
  // 6. CONSULTAR TERMOS APÓS AUTENTICAÇÃO
  // ==========================================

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
    refreshTermsStatus,
    clearTermsState,
  ]);

  // ==========================================
  // 7. LOGIN
  // ==========================================

  async function login(
    email: string,
    password: string
  ): Promise<void> {
    const sessionVersion =
      ++sessionVersionRef.current;

    const response =
      await authService.login(email, password);

    if (
      sessionVersion !== sessionVersionRef.current
    ) {
      return;
    }

    sessionStorage.setItem(
      TOKEN_KEY,
      response.token
    );

    clearTermsState();
    setTermsLoading(true);
    setUser(response.user);
    setLoading(false);
  }

  // ==========================================
  // 8. CADASTRO
  // ==========================================

  async function register(
    name: string,
    email: string,
    password: string,
    terms: TermsAcceptance
  ): Promise<void> {
    const sessionVersion =
      ++sessionVersionRef.current;

    const response =
      await authService.register(
        name,
        email,
        password,
        terms
      );

    if (
      sessionVersion !== sessionVersionRef.current
    ) {
      return;
    }

    sessionStorage.setItem(
      TOKEN_KEY,
      response.token
    );

    clearTermsState();
    setTermsLoading(true);
    setUser(response.user);
    setLoading(false);
  }

  // ==========================================
  // 9. ACEITAR TERMOS DE USO
  // ==========================================

  async function acceptCurrentTerms(
    version: string
  ): Promise<void> {
    const token =
      sessionStorage.getItem(TOKEN_KEY);

    if (!user || !token) {
      throw new Error(
        "Sua sessão expirou. Faça login novamente."
      );
    }

    if (acceptingTermsRef.current) return;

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

    const sessionVersion =
      sessionVersionRef.current;

    const isCurrentRequest = () =>
      requestId === termsRequestRef.current &&
      sessionVersion === sessionVersionRef.current &&
      sessionStorage.getItem(TOKEN_KEY) === token;

    setTermsLoading(true);
    setTermsError(null);

    try {
      const status = await acceptTerms(version);

      if (!isCurrentRequest()) return;

      setTermsStatus(status);

      setUser((currentUser) => {
        if (!currentUser) return null;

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

  // ==========================================
  // 10. LOGOUT
  // ==========================================

  function logout() {
    sessionVersionRef.current += 1;

    sessionStorage.removeItem(TOKEN_KEY);

    clearTermsState();

    setUser(null);
    setLoading(false);
  }

  // ==========================================
  // 11. DISPONIBILIZAR CONTEXTO
  // ==========================================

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
      {children}
    </AuthContext.Provider>
  );
}
