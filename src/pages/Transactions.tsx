import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, X, ArrowDownLeft, ArrowUpRight, CalendarDays, Search } from "lucide-react";
import type { Transaction } from "../types";
import {
  formatCurrency,
  formatDate,
} from "../utils/formatters";

type TransactionData = Omit<Transaction, "id">;
const expenseCategories = [
  "Alimentação",
  "Moradia",
  "Transporte",
  "Lazer",
  "Saúde",
  "Educação",
  "Outros",
];

const incomeCategories = [
  "Salário",
  "Freelance",
  "Investimentos",
  "Outros",
];


interface Props {
  transactions: Transaction[];
  onAdd: (
    data: Omit<Transaction, "id">
  ) => Promise<void>;
  onUpdate: (data: Transaction) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}


const initialForm: TransactionData = {
  description: "",
  category: "Outros",
  date: new Date().toLocaleDateString("en-CA"),
  amount: 0,
  type: "expense",
};

export default function Transactions({
  transactions,
  onAdd,
  onUpdate,
  onDelete,
}: Props) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TransactionData>(initialForm);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const filtered = useMemo(
    () =>
      transactions.filter((transaction) => {
        const matchesSearch = transaction.description
          .toLowerCase()
          .includes(search.toLowerCase());

        const matchesType =
          filter === "all" || transaction.type === filter;

        return matchesSearch && matchesType;
      }),
    [transactions, search, filter]
  );

  function openNew() {
    setEditingId(null);
    setForm({
      ...initialForm,
      date: new Date().toLocaleDateString("en-CA"),
    });
    setShowForm(true);
  }

  function openEdit(transaction: Transaction) {
    setEditingId(transaction.id);
    setForm({
      description: transaction.description,
      category: transaction.category,
      date: transaction.date,
      amount: transaction.amount,
      type: transaction.type,
    });
    setShowForm(true);
  }

  async function removeTransaction(id: string) {
    if (!window.confirm("Excluir esta movimentação?")) return;
    try {
      await onDelete(id);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Erro ao excluir movimentação.");
    }
  }

  function renderActions(transaction: Transaction) {
    return (
      <div className="flex shrink-0 items-center gap-2">
        <button type="button" aria-label="Editar movimentação"
          onClick={() => openEdit(transaction)}
          className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100">
          <Pencil size={18} />
        </button>
        <button type="button" aria-label="Excluir movimentação"
          onClick={() => void removeTransaction(transaction.id)}
          className="flex h-11 w-11 items-center justify-center rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100">
          <Trash2 size={18} />
        </button>
      </div>
    );
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      !form.description.trim() ||
      !Number.isFinite(form.amount) ||
      form.amount <= 0 ||
      !form.date
    ) {
      return;
    }

    const data = {
      ...form,
      description: form.description.trim(),
      amount: Number(form.amount),
    };

    try {
      if (editingId !== null) {
        await onUpdate({ ...data, id: editingId });
      } else {
        await onAdd(data);
      }

      setShowForm(false);
      setEditingId(null);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Erro ao salvar movimentação."
      );
    }
  }

  return (
    <div className="min-w-0 space-y-4 md:space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 md:text-2xl">
            Movimentações
          </h2>
          <p className="text-sm text-slate-500">
            Gerencie suas receitas e despesas.
          </p>
        </div>

        <button
          onClick={openNew}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-700 sm:w-auto"
        >
          <Plus size={18} />
          Nova movimentação
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Buscar movimentação"
          placeholder="Buscar movimentação..."
          className="w-full min-w-0 rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3"
        />

        </div>
        <select
          aria-label="Filtrar por tipo"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white p-3 sm:w-auto"
        >
          <option value="all">Todas</option>
          <option value="income">Receitas</option>
          <option value="expense">Despesas</option>
        </select>
      </div>

      {/* Cards para celulares e tablets */}
      <div className="space-y-3 lg:hidden">
        {filtered.map((transaction) => {
          const income = transaction.type === "income";
          const Icon = income ? ArrowDownLeft : ArrowUpRight;
          return (
            <article key={transaction.id} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${income ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
                  <Icon size={21} aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{transaction.description}</h3>
                  <p className="text-xs text-slate-500 [overflow-wrap:anywhere]">{transaction.category}</p>
                  <p className={`mt-1 text-xs font-medium ${income ? "text-emerald-600" : "text-rose-600"}`}>{income ? "Receita" : "Despesa"}</p>
                </div>
              </div>
              <p className={`mt-4 text-xl font-bold tabular-nums [overflow-wrap:anywhere] ${income ? "text-emerald-600" : "text-rose-600"}`}>
                {income ? "+ " : "− "}{formatCurrency(transaction.amount)}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <span className="flex items-center gap-2 text-xs text-slate-500">
                  <CalendarDays size={15} aria-hidden="true" />{formatDate(transaction.date)}
                </span>
                {renderActions(transaction)}
              </div>
            </article>
          );
        })}
      </div>

      {/* Tabela para desktop */}
      {filtered.length > 0 && (
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white lg:block">
        <table className="w-full min-w-[650px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-4">Descrição</th>
              <th className="p-4">Categoria</th>
              <th className="p-4">Data</th>
              <th className="p-4">Valor</th>
              <th className="p-4">Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((transaction) => (
              <tr key={transaction.id} className="border-t border-slate-100">
                <td className="p-4 font-medium">{transaction.description}</td>
                <td className="p-4">{transaction.category}</td>
                <td className="p-4">{formatDate(transaction.date)}</td>
                <td
                  className={`p-4 font-semibold ${
                    transaction.type === "income"
                      ? "text-emerald-600"
                      : "text-red-500"
                  }`}
                >
                  {transaction.type === "income" ? "+ " : "− "}
                  {formatCurrency(transaction.amount)}
                </td>
                <td className="p-4">
                  {renderActions(transaction)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

      </div>
      )}

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Nenhuma movimentação encontrada.
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-4">
          <form
            onSubmit={save}
            className="max-h-[calc(100dvh-1.5rem)] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold sm:text-xl">
                {editingId !== null ? "Editar" : "Nova"} movimentação
              </h3>
              <button type="button" aria-label="Fechar formulário" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-slate-100" onClick={() => setShowForm(false)}>
                <X size={22} />
              </button>
            </div>

            <label className="block text-sm">
              Tipo
              <select
                value={form.type}
                onChange={(event) => {
                  const type = event.target.value as Transaction["type"];

                  setForm({
                    ...form,
                    type,
                    category: type === "expense" ? "Outros" : "Salário",
                  });
                }}
                className="mt-1 min-w-0 w-full rounded-lg border border-slate-200 p-3 text-base"
              >
                <option value="expense">Despesa</option>
                <option value="income">Receita</option>
              </select>
            </label>

            <label className="block text-sm">
              Descrição
              <input
                required
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                className="mt-1 min-w-0 w-full rounded-lg border border-slate-200 p-3 text-base"
              />
            </label>

            
            <label className="block text-sm">
              Categoria
              <select
                required
                value={form.category}
                onChange={(event) =>
                  setForm({
                    ...form,
                    category: event.target.value,
                  })
                }
                className="mt-1 min-w-0 w-full rounded-lg border border-slate-200 p-3 text-base"
              >
                {!(
                  form.type === "expense"
                    ? expenseCategories
                    : incomeCategories
                ).includes(form.category) && (
                  <option value={form.category}>
                    {form.category}
                  </option>
                )}

                {(form.type === "expense"
                  ? expenseCategories
                  : incomeCategories
                ).map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>


            <label className="block text-sm">
              Data
              <input
                required
                type="date"
                value={form.date}
                onChange={(event) =>
                  setForm({ ...form, date: event.target.value })
                }
                className="mt-1 min-w-0 w-full rounded-lg border border-slate-200 p-3 text-base"
              />
            </label>

            <label className="block text-sm">
              Valor (R$)
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={form.amount || ""}
                onChange={(event) =>
                  setForm({ ...form, amount: Number(event.target.value) })
                }
                className="mt-1 min-w-0 w-full rounded-lg border border-slate-200 p-3 text-base"
              />
            </label>

            <button
              type="submit"
              className="w-full rounded-xl bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700"
            >
              Salvar movimentação
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
