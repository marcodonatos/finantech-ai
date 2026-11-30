
import { useState, type FormEvent } from "react";
import { PlusCircle } from "lucide-react";

import { useBudgetContext } from "../../hooks/useBudgetContext";

const categories = [
  "Alimentação",
  "Moradia",
  "Transporte",
  "Lazer",
  "Saúde",
  "Educação",
  "Outros",
];

function getCurrentMonth() {
  const today = new Date();

  return `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, "0")}`;
}

export default function BudgetForm() {
  const { saveBudget } = useBudgetContext();

  const [category, setCategory] = useState("Alimentação");
  const [limit, setLimit] = useState("");
  const [month, setMonth] = useState(getCurrentMonth);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSuccess("");

    const amount = Number(limit);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Informe um limite maior que zero.");
      return;
    }

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      setError("Selecione um mês válido.");
      return;
    }

    setSaving(true);

    try {
      await saveBudget(category, amount, month);

      setLimit("");
      setSuccess("Orçamento salvo com sucesso!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar o orçamento."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6"
    >
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
          <PlusCircle size={22} />
        </div>

        <div>
          <h3 className="font-bold text-slate-900">
            Novo orçamento
          </h3>

          <p className="text-sm text-slate-500">
            Defina um limite mensal de gastos.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <label className="block text-sm font-medium text-slate-700">
          Categoria

          <select
            value={category}
            disabled={saving}
            onChange={(event) => {
              setCategory(event.target.value);
              setSuccess("");
            }}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3"
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Limite mensal (R$)

          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            disabled={saving}
            value={limit}
            onChange={(event) => {
              setLimit(event.target.value);
              setSuccess("");
            }}
            placeholder="Ex.: 1000"
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Mês de referência

          <input
            type="month"
            required
            disabled={saving}
            value={month}
            onChange={(event) => {
              setMonth(event.target.value);
              setSuccess("");
            }}
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
          />
        </label>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 text-sm text-red-600"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="mt-3 text-sm text-green-600"
        >
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="mt-5 flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <PlusCircle size={18} />

        {saving ? "Salvando..." : "Salvar orçamento"}
      </button>
    </form>
  );
}
