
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

export default function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  positive = true,
  tone = "neutral",
}: SummaryCardProps) {
  const valueColors = {
    positive: "text-emerald-600",
    negative: "text-rose-600",
    neutral: "text-slate-900",
  };

  const TrendIcon = positive ? TrendingUp : TrendingDown;

  return (
    <article className="flex min-h-[170px] min-w-0 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm transition-shadow hover:shadow-md">
      <div className="flex min-h-12 items-center justify-center gap-3">
        <h3 className="max-w-[110px] text-sm font-medium leading-5 text-slate-500">
          {title}
        </h3>

        <div className="shrink-0 rounded-xl bg-blue-50 p-3 text-blue-600">
          <Icon size={20} />
        </div>
        </div>

        <p
          className={`mt-3 whitespace-nowrap text-xl font-bold tracking-tight tabular-nums xl:text-2xl ${valueColors[tone]}`}
        >
          {value}
        </p>

        <div className="mt-3 flex items-center justify-center gap-2">
        <TrendIcon
          size={15}
          className={
            positive ? "text-emerald-600" : "text-rose-600"
          }
        />

        <p className="max-w-[125px] text-xs leading-5 text-slate-500">
          {description}
        </p>
      </div>
    </article>
  );
}
