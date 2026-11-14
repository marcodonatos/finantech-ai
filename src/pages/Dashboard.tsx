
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
import { filterTransactionsByPeriod } from "../utils/financialFilters";
import { calculateFinancialSummary } from "../utils/financialCalculations";
import { useTransactions } from "../hooks/useTransactions";
import SummaryCard from "../components/dashboard/SummaryCard";
import CashFlowChart from "../components/dashboard/CashFlowChart";
import ExpenseChart from "../components/dashboard/ExpenseChart";
import RecentTransactions from "../components/dashboard/RecentTransactions";
import FinancialInsights from "../components/dashboard/FinancialInsights";
import MonthlyComparison from "../components/dashboard/MonthlyComparison";
import FinancialAlerts from "../components/dashboard/FinancialAlerts";
import BudgetOverview from "../components/dashboard/BudgetOverview";

const currency = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

export default function Dashboard() {
  const { transactions } = useTransactions();

  const [period, setPeriod] =
    useState<FinancialPeriod>("6m");

  // Filtra as movimentações pelo período selecionado
  const filteredTransactions = useMemo(
    () => filterTransactionsByPeriod(transactions, period),
    [transactions, period]
  );

  // Calcula os indicadores com base nas movimentações filtradas
  const summary = useMemo(
    () => calculateFinancialSummary(filteredTransactions),
    [filteredTransactions]
  );

  // Exibe as movimentações mais recentes primeiro
  const recentTransactions = useMemo(
    () =>
      [...filteredTransactions]
        .sort((a, b) => {
          const parseDate = (date: string) => {
            const [day, month, year] = date.split("/").map(Number);
            return new Date(year, month - 1, day).getTime();
          };

          return parseDate(b.date) - parseDate(a.date);
        })
        .slice(0, 5),
    [filteredTransactions]
  );

  const today = new Date();

const currentMonth = `${today.getFullYear()}-${String(
  today.getMonth() + 1
).padStart(2, "0")}`;

  return (
    <div className="space-y-6">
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
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Carteira"
          value={currency(summary.balance)}
          description="Saldo atual"
          icon={Wallet}
          tone={summary.balance >= 0 ? "positive" : "negative"}
        />

        <SummaryCard
          title="Receitas"
          value={currency(summary.income)}
          description="Entradas"
          icon={TrendingUp}
          tone="neutral"
        />

        <SummaryCard
          title="Despesas"
          value={currency(summary.expenses)}
          description="Saídas"
          icon={TrendingDown}
          positive={false}
          tone="negative"
        />

        <SummaryCard
          title="Taxa de economia"
          value={`${summary.savingsRate.toFixed(1)}%`}
          description="Saldo Percentual"
          icon={PiggyBank}
          positive={summary.savingsRate >= 0}
          tone={summary.savingsRate >= 0 ? "positive" : "negative"}
        />
      </section>

      {/* Gráficos */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <CashFlowChart transactions={filteredTransactions} period={period}/>

        <ExpenseChart transactions={filteredTransactions}/>
      </section>

      <BudgetOverview month={currentMonth} />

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