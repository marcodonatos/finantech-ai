
import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";

interface SummaryCardProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  positive?: boolean;
  tone?: "positive" | "negative" | "neutral";
}

const valueColors = {
  positive: "text-emerald-600",
  negative: "text-rose-600",
  neutral: "text-slate-900",
};

export default function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  positive = true,
  tone = "neutral",
}: SummaryCardProps) {
  const TrendIcon = positive ? TrendingUp : TrendingDown;

  return (
    <article
      className="
        flex h-full min-h-[132px] min-w-0 flex-col
        rounded-2xl border border-slate-200
        bg-white p-3 shadow-sm
        transition-shadow duration-200
        hover:shadow-md
        sm:min-h-[145px] sm:p-4
        xl:p-5
      "
    >
      {/* Título e ícone */}
      <div className="flex min-w-0 items-center justify-between gap-2">

        <h3 className="min-w-0 text-xs font-medium leading-5 text-slate-500 sm:text-sm">
          {title}
        </h3>

        <div
          className="
            flex h-8 w-8 shrink-0
            items-center justify-center
            rounded-xl bg-blue-50 text-blue-600
            sm:h-10 sm:w-10
          "
        >
          <Icon
            aria-hidden="true"
            className="h-4 w-4 sm:h-5 sm:w-5"
            strokeWidth={2}
          />
        </div>

      </div>

      {/* Valor financeiro */}
      <div className="flex flex-1 items-center py-3">

        <p
          title={value}
          className={`
            min-w-0 break-words
            text-base font-bold leading-tight
            tracking-tight tabular-nums
            [overflow-wrap:anywhere]
            sm:text-xl xl:text-2xl
            ${valueColors[tone]}
          `}
        >
          {value}
        </p>

      </div>

      {/* Descrição */}
      <div className="flex min-w-0 items-start gap-1.5">

        <TrendIcon
          size={14}
          aria-hidden="true"
          className={`mt-0.5 shrink-0 ${
            positive
              ? "text-emerald-600"
              : "text-rose-600"
          }`}
        />

        <p className="min-w-0 break-words text-[11px] leading-relaxed text-slate-500 sm:text-xs">
          {description}
        </p>

      </div>
    </article>
  );
}
