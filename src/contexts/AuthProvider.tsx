
import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { AuthContext } from "./AuthContext";
import {
  authService,
  type AuthUser,
} from "../services/authService";

const TOKEN_KEY = "finantech-auth-token";

interface Props {
  children: ReactNode;
}

export function AuthProvider({ children }: Props) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const token = sessionStorage.getItem(TOKEN_KEY);

      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const response = await authService.me(token);

        if (active) {
          setUser(response.user);
        }
      } catch {
        sessionStorage.removeItem(TOKEN_KEY);

        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  async function login(email: string, password: string) {
    const response = await authService.login(email, password);

    sessionStorage.setItem(TOKEN_KEY, response.token);
    setUser(response.user);
  }

  async function register(
    name: string,
    email: string,
    password: string
  ) {
    const response = await authService.register(
      name,
      email,
      password
    );

    sessionStorage.setItem(TOKEN_KEY, response.token);
    setUser(response.user);
  }

  function logout() {
    sessionStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
