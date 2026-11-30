
import { Target } from "lucide-react";
import type { FinancialGoal } from "../../types";

interface GoalsOverviewProps {
  goals: FinancialGoal[];
  loading?: boolean;
  error?: string | null;
}

const currency = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

export default function GoalsOverview({
  goals,
  loading = false,
  error = null,
}: GoalsOverviewProps) {
  const totalTarget = goals.reduce(
    (total, goal) => total + goal.targetAmount,
    0
  );

  const totalSaved = goals.reduce(
    (total, goal) => total + goal.currentAmount,
    0
  );

  const overallProgress =
    totalTarget > 0
      ? Math.min((totalSaved / totalTarget) * 100, 100)
      : 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
          <Target size={22} />
        </div>

        <div>
          <h3 className="font-bold text-slate-900">
            Minhas metas financeiras
          </h3>

          <p className="text-sm text-slate-500">
            Acompanhe o progresso dos seus objetivos.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">
          Carregando metas...
        </p>
      ) : error ? (
        <p
          role="alert"
          className="mt-6 text-sm text-red-600"
        >
          {error}
        </p>
      ) : goals.length === 0 ? (
        <p className="mt-6 text-sm text-slate-500">
          Nenhuma meta financeira cadastrada.
        </p>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Total das metas
              </p>
              <p className="mt-1 font-bold text-slate-900">
                {currency(totalTarget)}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Valor acumulado
              </p>
              <p className="mt-1 font-bold text-slate-900">
                {currency(totalSaved)}
              </p>
            </div>

            <div className="rounded-xl bg-blue-50 p-4">
              <p className="text-sm text-blue-600">
                Progresso geral
              </p>
              <p className="mt-1 font-bold text-blue-700">
                {overallProgress.toFixed(1)}%
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            {goals.map((goal) => {
              const progress =
                goal.targetAmount > 0
                  ? Math.min(
                      Math.max(
                        (goal.currentAmount /
                          goal.targetAmount) *
                          100,
                        0
                      ),
                      100
                    )
                  : 0;

              return (
                <div key={goal.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-slate-800">
                      {goal.name}
                    </p>

                    <span className="text-sm font-medium text-blue-600">
                      {progress.toFixed(1)}%
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`Progresso de ${goal.name}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                    className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                  >
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
                    <span>
                      Acumulado: {currency(goal.currentAmount)}
                    </span>

                    <span>
                      Meta: {currency(goal.targetAmount)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
