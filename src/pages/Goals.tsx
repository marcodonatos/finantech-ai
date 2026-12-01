
import { useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { useTransactions } from "../hooks/useTransactions";
import { Plus, Pencil, Trash2, Target, X } from "lucide-react";
import type { FinancialGoal, GoalInput } from "../types";
import BudgetForm from "../components/budgets/BudgetForm";
import BudgetOverview from "../components/dashboard/BudgetOverview";
import BudgetSummary from "../components/budgets/BudgetSummary";
import BudgetForecast from "../components/budgets/BudgetForecast";
import {
  formatCurrency,
  formatDate,
  formatPercentage,
} from "../utils/formatters";

interface GoalsProps {
  goals: FinancialGoal[];
  loading?: boolean;
  error?: string | null;
  onAdd: (data: GoalInput) => Promise<void>;
  onUpdate: (id: string, data: GoalInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onContribute: (id: string, amount: number) => Promise<void>;
}

const initialForm: GoalInput = {
  name: "",
  targetAmount: 0,
  deadline: "",
};

function getMonthlySavings(goal: FinancialGoal) {
  const remaining = Math.max(
    0,
    goal.targetAmount - goal.currentAmount
  );

  if (remaining === 0) return 0;

  const today = new Date();
  const [year, month] = goal.deadline.split("-").map(Number);

  const months =
    (year - today.getFullYear()) * 12 +
    (month - (today.getMonth() + 1)) + 1;

  return remaining / Math.max(1, months);
}

export default function Goals({
  goals,
  loading = false,
  error = null,
  onAdd,
  onUpdate,
  onDelete,
  onContribute,
}: GoalsProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<GoalInput>(initialForm);
  const [contributions, setContributions] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const { transactions } = useTransactions();

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const today = new Date();

    return `${today.getFullYear()}-${String(
      today.getMonth() + 1
    ).padStart(2, "0")}`;
  });

  const monthlyTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const date = transaction.date;

      if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return date.slice(0, 7) === selectedMonth;
      }

      const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date);

      return match
        ? `${match[3]}-${match[2]}` === selectedMonth
        : false;
    });
  }, [transactions, selectedMonth]);

  const monthlyIncome = monthlyTransactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);

  const monthlyExpenses = monthlyTransactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);

  function openNew() {
  setActionError(null);
  setEditingId(null);
  setForm(initialForm);
  setShowForm(true);
}

  function openEdit(goal: FinancialGoal) {
    setActionError(null);
    setEditingId(goal.id);
    setForm({
      name: goal.name,
      targetAmount: goal.targetAmount,
      deadline: goal.deadline,
    });
    setShowForm(true);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    const name = form.name.trim();

    if (
      !name ||
      !Number.isFinite(form.targetAmount) ||
      form.targetAmount <= 0 ||
      !form.deadline
    ) {
      setActionError("Preencha corretamente todos os campos.");
      return;
    }

    setSaving(true);
    setActionError(null);

    try {
      const data: GoalInput = { ...form, name };

      if (editingId !== null) {
        await onUpdate(editingId, data);
      } else {
        await onAdd(data);
      }

      setShowForm(false);
      setEditingId(null);
      setForm(initialForm);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar a meta."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleContribution(id: string) {
    if (actionId !== null) return;

    const amount = Number(contributions[id]);

    if (!Number.isFinite(amount) || amount <= 0) {
      setActionError("Informe uma contribuição válida.");
      return;
    }

    setActionId(id);
    setActionError(null);

    try {
      await onContribute(id, amount);

      setContributions((previous) => ({
        ...previous,
        [id]: "",
      }));
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Erro ao registrar contribuição."
      );
    } finally {
      setActionId(null);
    }
  }

  async function handleDelete(id: string) {
    if (actionId !== null) return;

    if (!window.confirm("Excluir esta meta?")) return;

    setActionId(id);
    setActionError(null);

    try {
      await onDelete(id);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Erro ao excluir meta."
      );
    } finally {
      setActionId(null);
    }
  }

  

  return (
    <div className="space-y-6">

      {loading && (
        <p role="status" className="text-sm text-blue-600">
          Carregando metas financeiras...
        </p>
      )}

      {(error || (!showForm && actionError)) && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {(!showForm && actionError) || error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Planejamento financeiro
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Organize seus objetivos e acompanhe seu progresso.
          </p>
        </div>

        <button
          onClick={openNew}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold sm:w-auto text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Nova meta
        </button>
      </div>


      <section className="space-y-5">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <CalendarDays size={22} />
              </div>

              <div>
                <h3 className="font-bold text-slate-900">
                  Histórico financeiro
                </h3>
                <p className="text-sm text-slate-500">
                  Consulte receitas e despesas por mês.
                </p>
              </div>
            </div>

            <input
              type="month"
              value={selectedMonth}
              onChange={(event) =>
                setSelectedMonth(event.target.value)
              }
              className="w-full min-w-0 rounded-xl border border-slate-200 px-4 py-3 text-base sm:w-auto"
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="min-w-0 rounded-xl bg-emerald-50 p-4">
              <p className="text-sm text-emerald-700">
                Receitas
              </p>
              <p className="mt-1 break-words text-xl font-bold text-emerald-700">
                {formatCurrency(monthlyIncome)}
              </p>
            </div>

            <div className="min-w-0 rounded-xl bg-red-50 p-4">
              <p className="text-sm text-red-700">
                Despesas
              </p>
              <p className="mt-1 break-words text-xl font-bold text-red-700">
                {formatCurrency(monthlyExpenses)}
              </p>
            </div>

            <div className="min-w-0 rounded-xl bg-blue-50 p-4">
              <p className="text-sm text-blue-700">
                Saldo do mês
              </p>
              <p className="mt-1 break-words text-xl font-bold text-blue-700">
                {formatCurrency(monthlyIncome - monthlyExpenses)}
              </p>
            </div>
          </div>

          {monthlyTransactions.length === 0 && (
            <p className="mt-4 text-sm text-slate-500">
              Nenhuma movimentação encontrada para este mês.
            </p>
          )}
        </div>

        <BudgetSummary month={selectedMonth} />
        <BudgetForm />
        <BudgetOverview month={selectedMonth} />
        <BudgetForecast month={selectedMonth} />
      </section>


      {!loading && !error && goals.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Target className="mx-auto mb-4 text-blue-600" size={40} />
          <h3 className="font-bold text-slate-900">
            Nenhuma meta cadastrada
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Crie sua primeira meta financeira para começar.
          </p>
        </div>
      ) : !loading && goals.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {goals.map((goal) => {
            const progress =
              goal.targetAmount > 0
                ? Math.min(
                    100,
                    Math.max(
                      0,
                      (goal.currentAmount / goal.targetAmount) * 100
                    )
                  )
                : 0;

            const remaining = Math.max(
              0,
              goal.targetAmount - goal.currentAmount
            );

            const monthlySavings = getMonthlySavings(goal);

            return (
              <article
                key={goal.id}
                className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words text-lg font-bold text-slate-900">
                      {goal.name}
                    </h3>
                    <p className="text-sm text-slate-500">
                      Prazo: {goal.deadline
                        ? formatDate(goal.deadline)
                        : "Não definido"}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      aria-label="Editar meta"
                      onClick={() => openEdit(goal)}
                      className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"
                    >
                      <Pencil size={18} />
                    </button>

                    <button
                      type="button"
                      aria-label="Excluir meta"
                      onClick={() => void handleDelete(goal.id)}
                      disabled={actionId !== null}
                      className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-500 disabled:opacity-50"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="text-2xl font-bold text-slate-900">
                      {formatCurrency(goal.currentAmount)}
                    </p>
                    <p className="text-sm text-slate-500">
                      de {formatCurrency(goal.targetAmount)}
                    </p>
                  </div>
                    <span className="font-semibold text-blue-600">
                      {formatPercentage(progress)}
                    </span>
                </div>

                <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
                  <div className="min-w-0 break-words rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Falta economizar</p>
                    <p className="font-bold text-slate-900">
                      {formatCurrency(remaining)}
                    </p>
                  </div>

                  <div className="min-w-0 break-words rounded-xl bg-blue-50 p-3">
                    <p className="text-xs text-blue-600">Por mês</p>
                    <p className="font-bold text-blue-700">
                      {formatCurrency(monthlySavings)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    step="0.01"
                    placeholder="Valor da contribuição"
                    aria-label={`Contribuição para ${goal.name}`}
                    value={contributions[goal.id] ?? ""}
                    onChange={(event) =>
                      setContributions((previous) => ({
                        ...previous,
                        [goal.id]: event.target.value,
                      }))
                    }
                    className="min-h-11 w-full min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-base"
                  />

                  
                  <button
                    type="button"
                    onClick={() => void handleContribution(goal.id)}
                    disabled={remaining === 0 || actionId !== null}
                    className="min-h-11 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {actionId === goal.id ? "Processando..." : "Adicionar"}
                  </button>

                </div>

                {remaining === 0 && (
                  <p className="mt-3 text-sm font-semibold text-emerald-600">
                    Meta concluída!
                  </p>
                )}
              </article>
            );
          })}
        </div>
      ) : null}

      {showForm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3">
          <form
            onSubmit={save}
            role="dialog"
            aria-modal="true"
            aria-labelledby="goal-form-title"
            className="max-h-[calc(100dvh-1.5rem)] w-full min-w-0 max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h3 id="goal-form-title" className="text-xl font-bold text-slate-900">
                {editingId ? "Editar meta" : "Nova meta"}
              </h3>

              <button
                type="button"
                aria-label="Fechar"
                disabled={saving}
                onClick={() => setShowForm(false)}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <label className="block text-sm">
              Nome da meta
              <input
                required
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder="Ex.: Reserva de emergência"
                className="mt-1 min-h-11 w-full min-w-0 rounded-xl border border-slate-200 p-3 text-base"
              />
            </label>

            <label className="block text-sm">
              Valor desejado (R$)
              <input
                required
                type="number"
                    inputMode="decimal"
                min="0.01"
                step="0.01"
                value={form.targetAmount || ""}
                onChange={(event) =>
                  setForm({
                    ...form,
                    targetAmount: Number(event.target.value),
                  })
                }
                className="mt-1 min-h-11 w-full min-w-0 rounded-xl border border-slate-200 p-3 text-base"
              />
            </label>

            <label className="block text-sm">
              Prazo
              <input
                required
                type="date"
                value={form.deadline}
                onChange={(event) =>
                  setForm({ ...form, deadline: event.target.value })
                }
                className="mt-1 min-h-11 w-full min-w-0 rounded-xl border border-slate-200 p-3 text-base"
              />
            </label>

            
            {actionError && (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {actionError}
              </p>
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                disabled={saving}
                onClick={() => { setShowForm(false); setActionError(null); }}
                className="min-h-11 w-full rounded-xl border border-slate-200 p-3 font-semibold text-slate-600 disabled:opacity-50"
              >
                Cancelar
              </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Salvando..." : "Salvar meta"}
            </button>
            </div>

          </form>
        </div>
      )}
    </div>
  );
}
