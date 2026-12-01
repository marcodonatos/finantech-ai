import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { FinancialPeriod } from "../utils/financialFilters";
import { calculateFinancialSummary } from "../utils/financialCalculations";
import type { Transaction, FinancialGoal, Investment, } from "../types";
import { Target, Landmark,} from "lucide-react";
import { calculatePortfolio } from "../utils/investmentCalculations";
import SummaryCard from "../components/dashboard/SummaryCard";
import CashFlowChart from "../components/dashboard/CashFlowChart";
import ExpenseChart from "../components/dashboard/ExpenseChart";
import RecentTransactions from "../components/dashboard/RecentTransactions";
import FinancialInsights from "../components/dashboard/FinancialInsights";
import MonthlyComparison from "../components/dashboard/MonthlyComparison";
import FinancialAlerts from "../components/dashboard/FinancialAlerts";
import BudgetOverview from "../components/dashboard/BudgetOverview";
import { filterTransactionsByPeriod, normalizeFinancialDate, } from "../utils/financialFilters";
import GoalsOverview from "../components/dashboard/GoalsOverview";

import { formatCurrency, formatPercentage, formatReturn } from "../utils/formatters";

interface DashboardProps {
  transactions: Transaction[];
  goals: FinancialGoal[];
  investments: Investment[];
  goalsLoading: boolean;
  investmentsLoading: boolean;
  goalsError: string | null;
  investmentsError: string | null;
  transactionsLoading: boolean;
  transactionsError: string | null;
  onRefreshTransactions: () => Promise<void>;
}


export default function Dashboard({
  transactions,
  transactionsLoading,
  transactionsError,
  onRefreshTransactions,
  goals,
  investments,
  goalsLoading,
  investmentsLoading,
  goalsError,
  investmentsError,
}: DashboardProps) {



  const [period, setPeriod] =
    useState<FinancialPeriod>("6m");

  // Filtra as movimentações pelo período selecionado
  const filteredTransactions = useMemo(
    () => filterTransactionsByPeriod(transactions, period),
    [transactions, period]
  );

  // Calcula os indicadores financeiros
  const summary = useMemo(
    () => calculateFinancialSummary(filteredTransactions),
    [filteredTransactions]
  );

  // Ordena as movimentações mais recentes
  const recentTransactions = useMemo(
    () =>
      [...filteredTransactions]
        .sort((a, b) =>
          normalizeFinancialDate(b.date).localeCompare(
            normalizeFinancialDate(a.date)
          )
        )
        .slice(0, 5),
    [filteredTransactions]
  );

  // Identifica o mês atual para os orçamentos
  const today = new Date();

  const currentMonth = `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, "0")}`;


const portfolio = useMemo(
  () => calculatePortfolio(investments),
  [investments]
);

const totalGoals = goals.length;


  return (
    <div className="min-w-0 space-y-4 md:space-y-6">

      {transactionsLoading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-700"
        >
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />

          Carregando suas informações financeiras...
        </div>
      )}

      {transactionsError && !transactionsLoading && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <p className="text-sm text-red-700">
            {transactionsError}
          </p>

          <button
            type="button"
            onClick={() => void onRefreshTransactions()}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* Título */}
      <section>
        <h2 className="text-2xl font-bold text-slate-900">
          Visão geral financeira
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Acompanhe sua vida financeira em um só lugar.
        </p>
      </section>

      {/* Filtro financeiro */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div>
          <p className="font-semibold text-slate-900">
            Período de análise
          </p>

          <p className="text-xs text-slate-500">
            Filtre os indicadores e gráficos financeiros.
          </p>
        </div>

        <select
          aria-label="Selecionar período financeiro"
          value={period}
          onChange={(event) =>
            setPeriod(event.target.value as FinancialPeriod)
          }
          className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700 outline-none focus:ring-2 focus:ring-blue-400"
        >
          <option value="month">Mês atual</option>
          <option value="3m">Últimos 3 meses</option>
          <option value="6m">Últimos 6 meses</option>
          <option value="all">Todo o período</option>
        </select>
      </div>


      {/* Indicadores financeiros */}
      {transactionsLoading || transactionsError ? (
        <section className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
          {["Carteira", "Receitas", "Despesas", "Taxa de economia"].map(
            (title) => (
              <div
                key={title}
                className="min-w-0 min-h-[132px] animate-pulse rounded-2xl border border-slate-200 bg-white p-3 sm:p-4"
              >
                <p className="text-sm text-slate-500">
                  {title}
                </p>

                <div className="mt-4 h-8 w-full max-w-32 rounded-lg bg-slate-200" />

                <div className="mt-3 h-3 w-full max-w-24 rounded bg-slate-100" />
              </div>
            )
          )}
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
          <SummaryCard
            title="Carteira"
            value={formatCurrency(summary.balance)}
            description="Saldo atual"
            icon={Wallet}
            tone={summary.balance >= 0 ? "positive" : "negative"}
          />

          <SummaryCard
            title="Receitas"
            value={formatCurrency(summary.income)}
            description="Entradas"
            icon={TrendingUp}
            tone="neutral"
          />

          <SummaryCard
            title="Despesas"
            value={formatCurrency(summary.expenses)}
            description="Saídas"
            icon={TrendingDown}
            positive={false}
            tone="negative"
          />

          <SummaryCard
            title="Taxa de economia"
            value={formatPercentage(summary.savingsRate)}
            description="Saldo percentual"
            icon={PiggyBank}
            positive={summary.savingsRate >= 0}
            tone={
              summary.savingsRate >= 0
                ? "positive"
                : "negative"
            }
          />
        </section>
      )}

      {/* Patrimônio e metas */}
      <section className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4">
        <SummaryCard
          title="Patrimônio investido"
          value={
            investmentsLoading
              ? "Carregando..."
              : formatCurrency(portfolio.currentValue)
          }
          description={
            investmentsLoading
              ? "Consultando investimentos"
              : `Rentabilidade: ${formatReturn(portfolio.profitability)} | Resultado: ${formatCurrency(portfolio.profit)}`
          }
          icon={Landmark}
          tone={
            portfolio.profit >= 0 ? "positive" : "negative"
          }
        />

        <SummaryCard
          title="Metas financeiras"
          value={
            goalsLoading
              ? "Carregando..."
              : String(totalGoals)
          }
          description="Metas cadastradas"
          icon={Target}
          tone="neutral"
        />
      </section>

      {(investmentsError || goalsError) && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {investmentsError && (
            <p>Investimentos: {investmentsError}</p>
          )}

          {goalsError && (
            <p>Metas: {goalsError}</p>
          )}
        </div>
      )}


      {/* Gráficos */}
      <section className="grid min-w-0 grid-cols-1 gap-3 md:gap-5 xl:grid-cols-2">
        <CashFlowChart transactions={filteredTransactions} period={period}/>

        <ExpenseChart transactions={filteredTransactions}/>
      </section>

      <BudgetOverview month={currentMonth} />

      {/* Progresso das metas financeiras */}
      <GoalsOverview goals={goals} loading={goalsLoading} error={goalsError} />

      {/* Comparativo mensal */}
      <MonthlyComparison transactions={transactions} />

      {/* Análise financeira */}
      <FinancialInsights transactions={filteredTransactions} />

      {/* Alertas financeiros */}
      <FinancialAlerts transactions={transactions} />

      {/* Assistente IA */}
      <section className="rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-5 md:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-blue-600 p-3 text-white">
              <Sparkles size={23} />
            </div>

            <div>
              <h3 className="font-bold text-slate-900">
                Seu assistente financeiro
              </h3>

              <p className="mt-1 max-w-xl text-sm leading-6 text-slate-600">
                Em breve, sua inteligência financeira poderá
                analisar seus gastos e identificar oportunidades
                de economia.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white opacity-60"
          >
            Conhecer assistente
            <ArrowRight size={17} />
          </button>
        </div>
      </section>

      {/* Últimas movimentações */}
      <RecentTransactions
        transactions={recentTransactions}
      />
    </div>
  );
}