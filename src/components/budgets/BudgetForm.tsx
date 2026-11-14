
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const amount = Number(limit);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Informe um limite maior que zero.");
      return;
    }

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      setError("Selecione um mês válido.");
      return;
    }

    saveBudget(category, amount, month);

    setLimit("");
    setError("");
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
            onChange={(event) => setCategory(event.target.value)}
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
            value={limit}
            onChange={(event) => setLimit(event.target.value)}
            placeholder="Ex.: 1000"
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Mês de referência
          <input
            type="month"
            required
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="mt-5 flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
      >
        <PlusCircle size={18} />
        Salvar orçamento
      </button>
    </form>
  );
}
