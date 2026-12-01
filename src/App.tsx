
import { useState } from "react";

import "./App.css";

import MainLayout from "./layout/MainLayout";
import Dashboard from "./pages/Dashboard";
import Transactions from "./pages/Transactions";
import Goals from "./pages/Goals";
import Investments from "./pages/Investments";
import Assistant from "./pages/Assistant";
import Login from "./pages/Login";

import { useAuth } from "./hooks/useAuth";
import { useTransactions } from "./hooks/useTransactions";
import { useGoals } from "./hooks/useGoals";
import { useInvestments } from "./hooks/useInvestments";

function AuthenticatedApp() {
  const [activePage, setActivePage] = useState("Dashboard");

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
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-8">
          <h2 className="text-xl font-bold text-slate-900">
            {activePage}
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Este módulo será desenvolvido nas próximas etapas
            do FinanTech AI.
          </p>
        </section>
      )}
    </MainLayout>
  );
}

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen w-full items-center justify-center bg-slate-50"
      >
        <div className="text-center">
          <div
            aria-hidden="true"
            className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600"
          />

          <p className="mt-4 text-sm font-medium text-slate-500">
            Carregando FinanTech AI...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return <AuthenticatedApp />;
}
