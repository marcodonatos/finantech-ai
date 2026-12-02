
import { createContext } from "react";

import type {
  AuthUser,
  TermsAcceptance,
} from "../services/authService";

import type {
  TermsStatus,
} from "../services/termsService";

// ==========================================
// 1. TIPAGEM DO CONTEXTO
// ==========================================

export interface AuthContextType {
  // Autenticação
  user: AuthUser | null;

  loading: boolean;

  login: (
    email: string,
    password: string
  ) => Promise<void>;

  register: (
    name: string,
    email: string,
    password: string,
    terms: TermsAcceptance
  ) => Promise<void>;

  logout: () => void;

  // ========================================
  // TERMOS DE USO
  // ========================================

  termsStatus: TermsStatus | null;

  termsLoading: boolean;

  termsError: string | null;

  refreshTermsStatus: () => Promise<void>;

  acceptCurrentTerms: (
    version: string
  ) => Promise<void>;
}

// ==========================================
// 2. CRIAÇÃO DO CONTEXTO
// ==========================================

export const AuthContext = createContext<
  AuthContextType | undefined
>(undefined);
