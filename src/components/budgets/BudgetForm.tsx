
import { useState, type FormEvent } from "react";

import {
  PlusCircle,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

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

const fieldClassName = `
  mt-2 block min-h-12 w-full min-w-0
  rounded-xl border border-slate-200
  bg-white px-3 py-3
  text-base text-slate-900
  outline-none transition
  focus:border-blue-500
  focus:ring-2 focus:ring-blue-100
  disabled:cursor-not-allowed
  disabled:bg-slate-50
  disabled:opacity-60
  sm:px-4 sm:text-sm
`;

export default function BudgetForm() {
  const { saveBudget } = useBudgetContext();

  const [category, setCategory] = useState("Alimentação");
  const [limit, setLimit] = useState("");
  const [month, setMonth] = useState(getCurrentMonth);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    clearMessages();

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
      aria-busy={saving}
      className="
        min-w-0 rounded-2xl
        border border-slate-200
        bg-white p-4 shadow-sm
        sm:p-5 lg:p-6
      "
    >
      {/* Cabeçalho */}
      <div className="mb-5 flex items-center gap-3">
        <div
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl bg-blue-50
            text-blue-600
            sm:h-12 sm:w-12
          "
        >
          <PlusCircle size={22} />
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-900 sm:text-base">
            Novo orçamento
          </h3>

          <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
            Defina um limite mensal de gastos.
          </p>
        </div>
      </div>

      {/* Campos do formulário */}
      <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">

        {/* Categoria */}
        <label className="block min-w-0 text-sm font-medium text-slate-700">
          Categoria

          <select
            value={category}
            disabled={saving}
            onChange={(event) => {
              setCategory(event.target.value);
              clearMessages();
            }}
            className={fieldClassName}
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        {/* Limite mensal */}
        <label className="block min-w-0 text-sm font-medium text-slate-700">
          Limite mensal (R$)

          <input
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            required
            disabled={saving}
            value={limit}
            onChange={(event) => {
              setLimit(event.target.value);
              clearMessages();
            }}
            placeholder="Ex.: 1000"
            className={fieldClassName}
          />
        </label>

        {/* Mês de referência */}
        <label className="block min-w-0 text-sm font-medium text-slate-700 md:col-span-2 xl:col-span-1">
          Mês de referência

          <input
            type="month"
            required
            disabled={saving}
            value={month}
            onChange={(event) => {
              setMonth(event.target.value);
              clearMessages();
            }}
            className={fieldClassName}
          />
        </label>
      </div>

      {/* Mensagem de erro */}
      {error && (
        <div
          role="alert"
          className="
            mt-4 flex items-start gap-2
            rounded-xl border border-rose-200
            bg-rose-50 p-3
            text-sm text-rose-600
          "
        >
          <AlertCircle
            size={18}
            className="mt-0.5 shrink-0"
          />

          <p className="min-w-0 leading-relaxed [overflow-wrap:anywhere]">
            {error}
          </p>
        </div>
      )}

      {/* Mensagem de sucesso */}
      {success && (
        <div
          role="status"
          className="
            mt-4 flex items-start gap-2
            rounded-xl border border-emerald-200
            bg-emerald-50 p-3
            text-sm text-emerald-700
          "
        >
          <CheckCircle2
            size={18}
            className="mt-0.5 shrink-0"
          />

          <p className="min-w-0 leading-relaxed">
            {success}
          </p>
        </div>
      )}

      {/* Botão de salvar */}
      <div className="mt-5 flex flex-col sm:flex-row sm:justify-end">
        <button
          type="submit"
          disabled={saving}
          className="
            flex min-h-12 w-full
            items-center justify-center gap-2
            rounded-xl bg-blue-600
            px-5 py-3
            text-sm font-semibold text-white
            transition-colors
            hover:bg-blue-700
            disabled:cursor-not-allowed
            disabled:opacity-60
            sm:w-auto
          "
        >
          {saving ? (
            <Loader2
              size={18}
              className="animate-spin"
            />
          ) : (
            <PlusCircle size={18} />
          )}

          {saving
            ? "Salvando..."
            : "Salvar orçamento"}
        </button>
      </div>
    </form>
  );
}
