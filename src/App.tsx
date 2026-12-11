import { lazy, Suspense, useState } from "react";

import "./App.css";

import MainLayout from "./layout/MainLayout";
import Login from "./pages/Login";

// Componente de aceite dos termos
import TermsAcceptanceCard from "./components/TermsAcceptanceCard";

// Configurações
import { TERMS_VERSION } from "./config/terms";

// Hooks
import { useAuth } from "./hooks/useAuth";
import { getSessionGeneration } from "./utils/authSession";
import { useTransactions } from "./hooks/useTransactions";
import { useGoals } from "./hooks/useGoals";
import { useInvestments } from "./hooks/useInvestments";

// Providers financeiros e assinaturas
import { TransactionsProvider } from "./contexts/TransactionsProvider";
import { BudgetsProvider } from "./contexts/BudgetsProvider";
import { SubscriptionProvider } from "./contexts/SubscriptionProvider";

// Páginas carregadas sob demanda
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Transactions = lazy(() => import("./pages/Transactions"));
const Goals = lazy(() => import("./pages/Goals"));
const Investments = lazy(() => import("./pages/Investments"));
const Assistant = lazy(() => import("./pages/Assistant"));
const Settings = lazy(() => import("./pages/Settings"));
const PrivacyPolicy = lazy(() => import("./pages/legal/PrivacyPolicy"));
const TermsOfUse = lazy(() => import("./pages/legal/TermsOfUse"));
const LandingPage = lazy(() => import("./pages/LandingPage"));
const Subscription = lazy(() => import("./pages/Subscription"));

// ==========================================
// 1. TIPOS DE NAVEGAÇÃO LEGAL
// ==========================================

type LegalPage = "privacy" | "terms";

interface LegalNavigationProps {
  onOpenLegalPage: (page: LegalPage) => void;
}

// ==========================================
// 2. LINKS LEGAIS
// ==========================================

function LegalLinks({
  onOpenLegalPage,
}: LegalNavigationProps) {
  return (
    <footer className="mt-6 border-t border-slate-200 px-4 py-5">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-500">

        <span>
          © {new Date().getFullYear()} FinanTech AI
        </span>

        <button
          type="button"
          onClick={() => onOpenLegalPage("privacy")}
          className="transition hover:text-blue-600 hover:underline"
        >
          Política de Privacidade
        </button>

        <button
          type="button"
          onClick={() => onOpenLegalPage("terms")}
          className="transition hover:text-blue-600 hover:underline"
        >
          Termos de Uso
        </button>

      </div>
    </footer>
  );
}

// ==========================================
// 3. TELA DE CARREGAMENTO
// ==========================================

interface LoadingScreenProps {
  message?: string;
}

function LoadingScreen({
  message = "Carregando FinanTech AI...",
}: LoadingScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-dvh w-full items-center justify-center bg-slate-50"
    >
      <div className="px-4 text-center">

        <div
          aria-hidden="true"
          className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600"
        />

        <p className="mt-4 text-sm font-medium text-slate-500">
          {message}
        </p>

      </div>
    </div>
  );
}

function PageLoading() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-48 items-center justify-center gap-3 text-sm text-slate-500">
      <div aria-hidden="true" className="h-6 w-6 animate-spin rounded-full border-2 border-blue-100 border-t-blue-600" />
      Carregando página...
    </div>
  );
}

// ==========================================
// 4. CONFIGURAÇÕES COM ACESSO RESTRITO
// ==========================================



function RestrictedAccount({
  onOpenLegalPage,
}: LegalNavigationProps) {
  const [restrictedPage, setRestrictedPage] =
    useState<"settings" | "subscription" | null>(
      null
    );

  const { logout } = useAuth();

  function navigateRestricted(
    page: "settings" | "subscription" | null
  ) {
    setRestrictedPage(page);
    window.scrollTo(0, 0);
  }

  if (restrictedPage !== null) {
    return (
      <div className="min-h-dvh bg-slate-50">

        {/* Cabeçalho */}

        <header className="border-b border-slate-200 bg-white">

          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">

            <div>

              <h1 className="text-lg font-bold text-blue-600">
                FinanTech AI
              </h1>

              <p className="text-xs text-slate-500">
                {restrictedPage === "subscription"
                  ? "Gerenciamento de assinatura"
                  : "Gerenciamento de conta e privacidade"}
              </p>

            </div>

            <div className="flex flex-wrap items-center gap-2">

              <button
                type="button"
                onClick={() => navigateRestricted(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Voltar
              </button>

              <button
                type="button"
                onClick={logout}
                className="rounded-xl border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
              >
                Sair
              </button>

            </div>

          </div>

        </header>

        {/* Conteúdo */}

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">

          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">

            Você pode consultar sua assinatura e gerenciar
            sua conta e seus dados pessoais sem aceitar
            os Termos de Uso vigentes.

            Os módulos financeiros permanecem bloqueados.

          </div>

          {/* Navegação restrita */}

          <nav
            aria-label="Gerenciamento de conta"
            className="mb-6 flex flex-wrap gap-2"
          >

            <button
              type="button"
              aria-current={
                restrictedPage === "settings"
                  ? "page"
                  : undefined
              }
              onClick={() =>
                navigateRestricted("settings")
              }
              className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                restrictedPage === "settings"
                  ? "border-blue-200 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              Conta e privacidade
            </button>

            <button
              type="button"
              aria-current={
                restrictedPage === "subscription"
                  ? "page"
                  : undefined
              }
              onClick={() =>
                navigateRestricted("subscription")
              }
              className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                restrictedPage === "subscription"
                  ? "border-blue-200 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              Minha assinatura
            </button>

          </nav>

          {/* Páginas permitidas */}

          <Suspense fallback={<PageLoading />}>

            {restrictedPage === "settings" ? (
              <Settings
                onOpenLegalPage={onOpenLegalPage}
              />
            ) : (
              <SubscriptionProvider>
                <Subscription />
              </SubscriptionProvider>
            )}

          </Suspense>

          <LegalLinks
            onOpenLegalPage={onOpenLegalPage}
          />

        </main>

      </div>
    );
  }

  return (
    <>

      <TermsAcceptanceCard
        onOpenLegalPage={onOpenLegalPage}
      />

      <div className="border-t border-slate-200 bg-slate-50 px-4 py-5 text-center">

        <p className="mb-3 text-sm text-slate-500">
          Deseja gerenciar sua conta, seus dados
          pessoais ou consultar sua assinatura?
        </p>

        <div className="flex flex-wrap justify-center gap-3">

          <button
            type="button"
            onClick={() =>
              navigateRestricted("settings")
            }
            className="rounded-xl border border-blue-200 bg-white px-5 py-3 text-sm font-medium text-blue-600 transition hover:bg-blue-50"
          >
            Gerenciar conta e privacidade
          </button>

          <button
            type="button"
            onClick={() =>
              navigateRestricted("subscription")
            }
            className="rounded-xl border border-blue-200 bg-white px-5 py-3 text-sm font-medium text-blue-600 transition hover:bg-blue-50"
          >
            Minha assinatura
          </button>

        </div>

      </div>

    </>
  );
}

// ==========================================
// 5. APLICAÇÃO AUTENTICADA
// ==========================================

function AuthenticatedApp({
  onOpenLegalPage,
}: LegalNavigationProps) {
  const [activePage, setActivePage] =
    useState("Dashboard");

  // Movimentações financeiras
  const {
    transactions,
    loading: transactionsLoading,
    error: transactionsError,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    refreshTransactions,
  } = useTransactions();

  // Metas financeiras
  const {
    goals,
    loading: goalsLoading,
    error: goalsError,
    addGoal,
    updateGoal,
    deleteGoal,
    contributeToGoal,
  } = useGoals();

  // Investimentos
  const {
    investments,
    loading: investmentsLoading,
    error: investmentsError,
    addInvestment,
    updateInvestment,
    deleteInvestment,
  } = useInvestments();

  return (
    <MainLayout
      activePage={activePage}
      onNavigate={setActivePage}
    >
      <Suspense fallback={<PageLoading />}>
        {activePage === "Dashboard" ? (
          <Dashboard
            transactions={transactions}
            transactionsLoading={transactionsLoading}
            transactionsError={transactionsError}
            onRefreshTransactions={refreshTransactions}
            goals={goals}
            investments={investments}
            goalsLoading={goalsLoading}
            investmentsLoading={investmentsLoading}
            goalsError={goalsError}
            investmentsError={investmentsError}
          />
        ) : activePage === "Movimentações" ? (
          <Transactions
            transactions={transactions}
            onAdd={addTransaction}
            onUpdate={updateTransaction}
            onDelete={deleteTransaction}
          />
        ) : activePage === "Planejamento" ? (
          <Goals
            goals={goals}
            loading={goalsLoading}
            error={goalsError}
            onAdd={addGoal}
            onUpdate={updateGoal}
            onDelete={deleteGoal}
            onContribute={contributeToGoal}
          />
        ) : activePage === "Investimentos" ? (
          <Investments
            investments={investments}
            loading={investmentsLoading}
            error={investmentsError}
            onAdd={addInvestment}
            onUpdate={updateInvestment}
            onDelete={deleteInvestment}
          />
        ) : activePage === "Assistente IA" ? (
          <Assistant />
        ) : activePage === "Assinatura" ? (
          <Subscription />
        ) : activePage === "Configurações" ? (
          <Settings
            onOpenLegalPage={onOpenLegalPage}
          />
        ) : (

          <section className="rounded-2xl border border-slate-200 bg-white p-8">

            <h2 className="text-xl font-bold text-slate-900">
              {activePage}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Este módulo será desenvolvido nas próximas
              etapas do FinanTech AI.
            </p>

          </section>
        )}

      </Suspense>

      {/* Links legais dentro da plataforma */}
      <LegalLinks
        onOpenLegalPage={onOpenLegalPage}
      />

    </MainLayout>
  );
}

// ==========================================
// 6. COMPONENTE PRINCIPAL
// ==========================================

function SessionApp() {
  const {
    user,
    loading,
    termsStatus,
    termsLoading,
    termsError,
  } = useAuth();

  const [legalPage, setLegalPage] =
    useState<LegalPage | null>(null);

    const [publicPage, setPublicPage] = useState<
      "landing" | "login" | "register"
    >("landing");

    function navigatePublic(
      page: "landing" | "login" | "register"
    ) {
      setPublicPage(page);
      window.scrollTo(0, 0);
    }

  // ========================================
  // 7. NAVEGAÇÃO LEGAL
  // ========================================

  function openLegalPage(page: LegalPage) {
    setLegalPage(page);
    window.scrollTo(0, 0);
  }

  function closeLegalPage() {
    setLegalPage(null);
    window.scrollTo(0, 0);
  }

  // ========================================
  // 8. VALIDAÇÃO DOS TERMOS
  // ========================================

  const hasValidTerms =
    !!user &&
    !termsLoading &&
    !termsError &&
    termsStatus?.accepted === true &&
    termsStatus.acceptedAt !== null &&
    termsStatus.acceptedVersion === TERMS_VERSION &&
    termsStatus.currentVersion === TERMS_VERSION;

  // ========================================
  // 9. CARREGAMENTO DA AUTENTICAÇÃO
  // ========================================

  if (loading) {
    return <LoadingScreen />;
  }

  // ========================================
  // 10. CONTROLE DE ACESSO
  // ========================================

  return (
    <>
      {/* Preserva o estado durante a leitura
          dos documentos legais */}

      <div
        hidden={legalPage !== null}
      >

       {!user ? (
        publicPage === "landing" ? (
          <Suspense
            fallback={<LoadingScreen />}
          >
            <LandingPage
              onLogin={() => navigatePublic("login")}
              onRegister={() => navigatePublic("register")}
              onOpenLegalPage={openLegalPage}
            />
          </Suspense>
        ) : (
          <Login
            key={publicPage}
            initialMode={publicPage}
            onOpenLegalPage={openLegalPage}
            onBack={() => navigatePublic("landing")}
          />
        )
      ) : hasValidTerms ? (

          // Recursos financeiros liberados
          // somente após o aceite válido
          <SubscriptionProvider>
            <TransactionsProvider>
              <BudgetsProvider>
                <AuthenticatedApp
                  onOpenLegalPage={openLegalPage}
                />
              </BudgetsProvider>
            </TransactionsProvider>
          </SubscriptionProvider>


        ) : (

          // Acesso restrito aos recursos
          // de conta e privacidade
          <RestrictedAccount
            onOpenLegalPage={openLegalPage}
          />

        )}

      </div>

      <Suspense fallback={<LoadingScreen message="Carregando documento..." />}>
        {/* Política de Privacidade */}
        {legalPage === "privacy" && (
          <PrivacyPolicy
            onBack={closeLegalPage}
          />
        )}

        {/* Termos de Uso */}
        {legalPage === "terms" && (
          <TermsOfUse
            onBack={closeLegalPage}
          />
        )}

      </Suspense>

    </>
  );
}

// Reinicializar toda a interface quando a sessão mudar.
export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  const sessionKey = `${user?.id ?? "guest"}:${getSessionGeneration()}`;

  return <SessionApp key={sessionKey} />;
}
