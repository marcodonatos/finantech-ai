
import { useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  TrendingUp,
  TrendingDown,
  Wallet,
  PieChart as PieChartIcon,
  X,
} from "lucide-react";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";

import type {
  Investment,
  InvestmentInput,
  InvestmentCategory,
} from "../types";

import {
  calculatePortfolio,
  calculateAllocation,
} from "../utils/investmentCalculations";

import MarketOverview from "../components/market/MarketOverview";

import MarketHistoryChart from "../components/market/MarketHistoryChart";


interface InvestmentsProps {
  investments: Investment[];
  loading?: boolean;
  error?: string | null;

  onAdd: (data: InvestmentInput) => Promise<void>;

  onUpdate: (
    id: string,
    data: InvestmentInput
  ) => Promise<void>;

  onDelete: (id: string) => Promise<void>;
}


const categories: InvestmentCategory[] = [
  "Renda fixa",
  "Ações",
  "FIIs",
  "ETFs",
  "Criptomoedas",
  "Outros",
];

const COLORS = [
  "#2563eb",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
];

const currency = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const initialForm: InvestmentInput = {
  name: "",
  ticker: "",
  category: "Renda fixa",
  quantity: 1,
  averagePrice: 0,
  currentPrice: 0,
};


export default function Investments({
  investments,
  loading = false,
  error = null,
  onAdd,
  onUpdate,
  onDelete,
}: InvestmentsProps) {
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [form, setForm] =
    useState<InvestmentInput>(initialForm);

  const [saving, setSaving] = useState(false);

  const [deletingId, setDeletingId] =
    useState<string | null>(null);

  const [actionError, setActionError] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState<string | null>(null);


  const portfolio = calculatePortfolio(investments);
  const allocation = calculateAllocation(investments);

  function openNew() {
    setActionError(null);
    setSuccess(null);
    setEditingId(null);
    setForm(initialForm);
    setShowForm(true);
  }

  function openEdit(investment: Investment) {
    setActionError(null);
    setSuccess(null);
    setEditingId(investment.id);
    setForm({
      name: investment.name,
      ticker: investment.ticker,
      category: investment.category,
      quantity: investment.quantity,
      averagePrice: investment.averagePrice,
      currentPrice: investment.currentPrice,
    });
    setShowForm(true);
  }

  
async function save(
  event: React.FormEvent<HTMLFormElement>
) {
  event.preventDefault();

  if (saving) return;

  setActionError(null);
  setSuccess(null);

  const data: InvestmentInput = {
    ...form,
    name: form.name.trim(),
    ticker: form.ticker.trim().toUpperCase(),
  };

  if (
    !data.name ||
    !Number.isFinite(data.quantity) ||
    data.quantity <= 0 ||
    !Number.isFinite(data.averagePrice) ||
    data.averagePrice < 0 ||
    !Number.isFinite(data.currentPrice) ||
    data.currentPrice < 0
  ) {
    setActionError(
      "Preencha corretamente os dados do investimento."
    );
    return;
  }

  setSaving(true);

  try {
    if (editingId !== null) {
      await onUpdate(editingId, data);
      setSuccess("Investimento atualizado com sucesso!");
    } else {
      await onAdd(data);
      setSuccess("Investimento cadastrado com sucesso!");
    }

    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
  } catch (err) {
    setActionError(
      err instanceof Error
        ? err.message
        : "Não foi possível salvar o investimento."
    );
  } finally {
    setSaving(false);
  }
}

async function handleDelete(id: string) {
  if (deletingId !== null) return;

  if (!window.confirm("Excluir investimento?")) {
    return;
  }

  setDeletingId(id);
  setActionError(null);
  setSuccess(null);

  try {
    await onDelete(id);
    setSuccess("Investimento excluído com sucesso!");
  } catch (err) {
    setActionError(
      err instanceof Error
        ? err.message
        : "Não foi possível excluir o investimento."
    );
  } finally {
    setDeletingId(null);
  }
}


  return (
    <div className="min-w-0 space-y-5 md:space-y-6">

      {loading && (
        <p role="status" className="text-sm text-blue-600">
          Carregando investimentos...
        </p>
      )}

      {(error || actionError) && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {actionError || error}
        </div>
      )}

      {success && (
        <p
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          {success}
        </p>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 md:text-2xl">
            Minha carteira
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Acompanhe seus investimentos cadastrados.
          </p>
        </div>

        <button
          onClick={openNew}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 sm:w-auto"
        >
          <Plus size={18} />
          Novo investimento
        </button>
      </div>

      <section>

        <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
          {[
          {
            title: "Total investido",
            value: currency(portfolio.totalInvested),
            icon: Wallet,
          },
          {
            title: "Valor atual",
            value: currency(portfolio.currentValue),
            icon: PieChartIcon,
          },
          {
            title: "Resultado",
            value: currency(portfolio.profit),
            icon: portfolio.profit >= 0
              ? TrendingUp
              : TrendingDown,
          },
          {
            title: "Rentabilidade",
            value: `${portfolio.profitability.toFixed(2)}%`,
            icon: portfolio.profit >= 0
              ? TrendingUp
              : TrendingDown,
          },
            
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="flex min-h-[110px] min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3 shadow-sm md:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-slate-500 md:text-sm">
                    {item.title}
                  </p>

                  <Icon
                    size={20}
                    className="shrink-0 text-blue-600"
                  />
                </div>

                <p className={`mt-3 break-words text-base font-bold tracking-tight tabular-nums md:text-xl ${
                    item.title === "Resultado" || item.title === "Rentabilidade"
                      ? portfolio.profit < 0 ? "text-rose-600" : "text-emerald-600"
                      : "text-slate-900"
                  }`}>
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>

      </section>

      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
        <h3 className="font-bold text-slate-900">
          Distribuição da carteira
        </h3>
        <p className="text-sm text-slate-500">
          Composição por categoria de investimento
        </p>

        {allocation.length === 0 ? (
          <p className="py-12 text-center text-slate-500">
            Cadastre investimentos para visualizar o gráfico.
          </p>
        ) : (
          <div className="mt-5 h-64 w-full min-w-0 md:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={allocation}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="40%"
                  outerRadius="75%"
                  paddingAngle={3}
                >
                  {allocation.map((item, index) => (
                    <Cell
                      key={item.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(value) => currency(Number(value))}
                />

                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

       <MarketOverview />

       <MarketHistoryChart />

      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
        <h3 className="mb-4 font-bold text-slate-900">
          Meus ativos
        </h3>

        {!loading && investments.length === 0 ? (
          <p className="py-8 text-center text-slate-500">
            Nenhum investimento cadastrado.
          </p>
        ) : (
          <>
          <div className="space-y-3 md:hidden">
            {investments.map((item) => {
              const invested = item.quantity * item.averagePrice;
              const current = item.quantity * item.currentPrice;
              const profit = current - invested;
              return (
                <article key={item.id} className="min-w-0 rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 break-words">
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">{item.ticker || "Sem código"} · {item.category}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button type="button" aria-label={`Editar ${item.name}`} onClick={() => openEdit(item)} className="rounded-xl bg-blue-50 p-3 text-blue-600"><Pencil size={18} /></button>
                      <button type="button" aria-label={`Excluir ${item.name}`} disabled={deletingId !== null} onClick={() => void handleDelete(item.id)} className="rounded-xl bg-rose-50 p-3 text-rose-600 disabled:opacity-50"><Trash2 size={18} /></button>
                    </div>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-sm">
                    {[
                      { label: "Quantidade", value: item.quantity.toLocaleString("pt-BR", { maximumFractionDigits: 8 }) },
                      { label: "Investido", value: currency(invested) },
                      { label: "Valor atual", value: currency(current) },
                      { label: "Resultado", value: currency(profit) },
                    ].map((field) => (
                      <div key={field.label} className="min-w-0">
                        <dt className="text-xs text-slate-500">{field.label}</dt>
                        <dd className={`break-words font-semibold ${field.label === "Resultado" ? profit < 0 ? "text-rose-600" : "text-emerald-600" : "text-slate-900"}`}>{field.value}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              );
            })}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="border-b text-slate-500">
                <tr>
                  <th className="p-3">Ativo</th>
                  <th className="p-3">Categoria</th>
                  <th className="p-3">Quantidade</th>
                  <th className="p-3">Investido</th>
                  <th className="p-3">Valor atual</th>
                  <th className="p-3">Ações</th>
                </tr>
              </thead>

              <tbody>
                {investments.map((item) => (
                  <tr key={item.id} className="border-b">
                    <td className="p-3">
                      <p className="font-semibold">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {item.ticker || "Sem código"}
                      </p>
                    </td>

                    <td className="p-3">{item.category}</td>
                    <td className="p-3">{item.quantity}</td>
                    <td className="p-3">
                      {currency(item.quantity * item.averagePrice)}
                    </td>
                    <td className="p-3">
                      {currency(item.quantity * item.currentPrice)}
                    </td>

                    <td className="p-3">
                      <div className="flex gap-3">
                        <button
                          aria-label={`Editar ${item.name}`}
                          onClick={() => openEdit(item)}
                          className="text-blue-600"
                        >
                          <Pencil size={18} />
                        </button>

                        
                        <button
                          type="button"
                          aria-label={`Excluir ${item.name}`}
                          disabled={deletingId !== null}
                          onClick={() => void handleDelete(item.id)}
                          className="text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Trash2 size={18} />
                        </button>

                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>

      {showForm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-3 sm:p-4">
          <form
            onSubmit={save}
            role="dialog"
            aria-modal="true"
            aria-labelledby="investment-form-title"
            className="max-h-[calc(100dvh-1.5rem)] w-full max-w-lg space-y-3 overflow-y-auto overscroll-contain rounded-2xl bg-white p-4 shadow-xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h3 id="investment-form-title" className="text-lg font-bold text-slate-900">
                {editingId ? "Editar investimento" : "Novo investimento"}
              </h3>

              <button
                type="button"
                aria-label="Fechar"
                disabled={saving}
                className="rounded-lg p-2 text-slate-500 disabled:opacity-50"
                onClick={() => setShowForm(false)}
              >
                <X size={22} />
              </button>
            </div>

            <label className="block text-sm">
              Nome do ativo
              <input
                required
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder="Ex.: Tesouro IPCA+"
                disabled={saving}
                className="mt-1 min-w-0 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base text-slate-900"
              />
            </label>

            <label className="block text-sm">
              Código (opcional)
              <input
                value={form.ticker}
                onChange={(event) =>
                  setForm({ ...form, ticker: event.target.value })
                }
                placeholder="Ex.: PETR4"
                disabled={saving}
                className="mt-1 min-w-0 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base text-slate-900"
              />
            </label>

            <label className="block text-sm">
              Categoria
              <select
                value={form.category}
                onChange={(event) =>
                  setForm({
                    ...form,
                    category: event.target.value as InvestmentCategory,
                  })
                }
                disabled={saving}
                className="mt-1 min-w-0 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base text-slate-900"
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm">
              Quantidade
              <input
                required
                type="number"
                inputMode="decimal"
                min="0.000001"
                step="any"
                value={form.quantity}
                onChange={(event) =>
                  setForm({
                    ...form,
                    quantity: Number(event.target.value),
                  })
                }
                disabled={saving}
                className="mt-1 min-w-0 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base text-slate-900"
              />
            </label>

            <label className="block text-sm">
              Preço médio de aquisição (R$)
              <input
                required
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={form.averagePrice}
                onChange={(event) =>
                  setForm({
                    ...form,
                    averagePrice: Number(event.target.value),
                  })
                }
                disabled={saving}
                className="mt-1 min-w-0 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base text-slate-900"
              />
            </label>

            <label className="block text-sm">
              Preço atual informado (R$)
              <input
                required
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={form.currentPrice}
                onChange={(event) =>
                  setForm({
                    ...form,
                    currentPrice: Number(event.target.value),
                  })
                }
                disabled={saving}
                className="mt-1 min-w-0 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base text-slate-900"
              />
            </label>

            <p className="text-xs text-slate-500">
              Os preços são informados manualmente e não representam
              cotações de mercado em tempo real.
            </p>
              {actionError && (
                <p role="alert" className="text-sm text-red-600">
                  {actionError}
                </p>
              )}

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Salvando..." : "Salvar investimento"}
            </button>

          </form>
        </div>
      )}
    </div>
    
  );
}
