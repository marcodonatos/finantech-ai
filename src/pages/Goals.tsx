
import { useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { useTransactions } from "../hooks/useTransactions";
import { Plus, Pencil, Trash2, Target } from "lucide-react";
import type { FinancialGoal, GoalInput } from "../types";
import BudgetForm from "../components/budgets/BudgetForm";
import BudgetOverview from "../components/dashboard/BudgetOverview";
import BudgetSummary from "../components/budgets/BudgetSummary";
import BudgetForecast from "../components/budgets/BudgetForecast";

interface GoalsProps {
  goals: FinancialGoal[];
  loading?: boolean;
  error?: string | null;
  onAdd: (data: GoalInput) => Promise<void>;
  onUpdate: (id: string, data: GoalInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onContribute: (id: string, amount: number) => Promise<void>;
}

const currency = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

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

      {(error || actionError) && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {actionError || error}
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
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Nova meta
        </button>
      </div>


      <section className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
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
              className="rounded-xl border border-slate-200 px-4 py-3"
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="min-w-0 rounded-xl bg-emerald-50 p-4">
              <p className="text-sm text-emerald-700">
                Receitas
              </p>
              <p className="mt-1 break-words text-xl font-bold text-emerald-700">
                {currency(monthlyIncome)}
              </p>
            </div>

            <div className="min-w-0 rounded-xl bg-red-50 p-4">
              <p className="text-sm text-red-700">
                Despesas
              </p>
              <p className="mt-1 break-words text-xl font-bold text-red-700">
                {currency(monthlyExpenses)}
              </p>
            </div>

            <div className="min-w-0 rounded-xl bg-blue-50 p-4">
              <p className="text-sm text-blue-700">
                Saldo do mês
              </p>
              <p className="mt-1 break-words text-xl font-bold text-blue-700">
                {currency(monthlyIncome - monthlyExpenses)}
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
            const progress = Math.min(
              100,
              (goal.currentAmount / goal.targetAmount) * 100
            );

            const remaining = Math.max(
              0,
              goal.targetAmount - goal.currentAmount
            );

            const monthlySavings = getMonthlySavings(goal);

            return (
              <article
                key={goal.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {goal.name}
                    </h3>
                    <p className="text-sm text-slate-500">
                      Prazo: {goal.deadline.split("-").reverse().join("/")}
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      aria-label="Editar meta"
                      onClick={() => openEdit(goal)}
                      className="text-blue-600"
                    >
                      <Pencil size={18} />
                    </button>

                    <button
                      type="button"
                      aria-label="Excluir meta"
                      onClick={() => void handleDelete(goal.id)}
                      disabled={actionId !== null}
                      className="text-red-500 disabled:opacity-50"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="text-2xl font-bold text-slate-900">
                      {currency(goal.currentAmount)}
                    </p>
                    <p className="text-sm text-slate-500">
                      de {currency(goal.targetAmount)}
                    </p>
                  </div>

                  <span className="font-semibold text-blue-600">
                    {progress.toFixed(1)}%
                  </span>
                </div>

                <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Falta economizar</p>
                    <p className="font-bold text-slate-900">
                      {currency(remaining)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-blue-50 p-3">
                    <p className="text-xs text-blue-600">Por mês</p>
                    <p className="font-bold text-blue-700">
                      {currency(monthlySavings)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex gap-2">
                  <input
                    type="number"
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
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />

                  
                  <button
                    type="button"
                    onClick={() => void handleContribution(goal.id)}
                    disabled={remaining === 0 || actionId !== null}
                    className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={save}
            className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-900">
                {editingId ? "Editar meta" : "Nova meta"}
              </h3>

              <button
                type="button"
                aria-label="Fechar"
                disabled={saving}
                onClick={() => setShowForm(false)}
                className="disabled:cursor-not-allowed disabled:opacity-50"
              >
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
                className="mt-1 w-full rounded-xl border p-3"
              />
            </label>

            <label className="block text-sm">
              Valor desejado (R$)
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={form.targetAmount || ""}
                onChange={(event) =>
                  setForm({
                    ...form,
                    targetAmount: Number(event.target.value),
                  })
                }
                className="mt-1 w-full rounded-xl border p-3"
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
                className="mt-1 w-full rounded-xl border p-3"
              />
            </label>

            
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Salvando..." : "Salvar meta"}
            </button>

          </form>
        </div>
      )}
    </div>
  );
}
