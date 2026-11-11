
import { useMemo } from "react";
import {
  BellRing,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import type { Transaction } from "../../types";

import {
  generateFinancialAlerts,
} from "../../utils/financialAlerts";

interface Props {
  transactions: Transaction[];
}

const styles = {
  danger: {
    icon: AlertCircle,
    bg: "bg-rose-50",
    color: "text-rose-600",
  },
  warning: {
    icon: AlertTriangle,
    bg: "bg-amber-50",
    color: "text-amber-600",
  },
  success: {
    icon: CheckCircle2,
    bg: "bg-emerald-50",
    color: "text-emerald-600",
  },
};

export default function FinancialAlerts({
  transactions,
}: Props) {
  const alerts = useMemo(
    () => generateFinancialAlerts(transactions),
    [transactions]
  );

  const activeAlerts = alerts.filter(
    (alert) => alert.severity !== "success"
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
            <BellRing size={22} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              Alertas financeiros
            </h3>

            <p className="text-sm text-slate-500">
              Acompanhamento automático do seu orçamento
            </p>
          </div>
        </div>

        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          {activeAlerts.length}{" "}
          {activeAlerts.length === 1 ? "alerta" : "alertas"}
        </span>
      </div>

      {transactions.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
          Cadastre movimentações para começar a receber alertas.
        </p>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => {
            const style = styles[alert.severity];
            const Icon = style.icon;

            return (
              <article
                key={alert.id}
                className={`flex items-start gap-3 rounded-xl ${style.bg} p-4`}
              >
                <Icon
                  size={20}
                  className={`mt-0.5 shrink-0 ${style.color}`}
                />

                <div>
                  <h4 className="font-semibold text-slate-900">
                    {alert.title}
                  </h4>

                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    {alert.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
