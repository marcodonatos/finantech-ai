
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  ChartNoAxesCombined,
  Target,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

// Dados exclusivamente ilustrativos
const cashFlowData = [
  { month: "Jul", income: 5800, expense: 3800 },
  { month: "Ago", income: 6500, expense: 4200 },
  { month: "Set", income: 6200, expense: 3900 },
  { month: "Out", income: 7400, expense: 4600 },
  { month: "Nov", income: 7800, expense: 4500 },
  { month: "Dez", income: 8500, expense: 4280 },
];

const expenseData = [
  { name: "Moradia", value: 1800, color: "#2563eb" },
  { name: "Alimentação", value: 1000, color: "#10b981" },
  { name: "Transporte", value: 650, color: "#f59e0b" },
  { name: "Lazer", value: 430, color: "#8b5cf6" },
  { name: "Outros", value: 400, color: "#94a3b8" },
];

const goals = [
  {
    name: "Reserva de emergência",
    current: 15000,
    target: 20000,
    color: "bg-blue-600",
  },
  {
    name: "Viagem",
    current: 3000,
    target: 5000,
    color: "bg-emerald-500",
  },
  {
    name: "Novo veículo",
    current: 14000,
    target: 40000,
    color: "bg-violet-500",
  },
];

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function formatCurrency(value: number) {
  return currencyFormatter.format(value);
}

const currentMonth = cashFlowData[cashFlowData.length - 1]!;

const summaryCards = [
  {
    title: "Receitas",
    value: currentMonth.income,
    icon: ArrowDownLeft,
    iconColor: "bg-emerald-50 text-emerald-600",
    valueColor: "text-emerald-600",
  },
  {
    title: "Despesas",
    value: currentMonth.expense,
    icon: ArrowUpRight,
    iconColor: "bg-rose-50 text-rose-600",
    valueColor: "text-rose-600",
  },
  {
    title: "Saldo",
    value: currentMonth.income - currentMonth.expense,
    icon: Wallet,
    iconColor: "bg-blue-50 text-blue-600",
    valueColor: "text-blue-600",
  },
];

export default function DashboardPreview() {
  return (
    <section
      id="demonstracao"
      className="scroll-mt-24 bg-slate-50 py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Apresentação */}
        <div className="mx-auto mb-12 max-w-3xl text-center">

          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700">
            <ChartNoAxesCombined
              size={16}
              aria-hidden="true"
            />
            Conheça a plataforma
          </div>

          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Suas finanças em{" "}
            <span className="text-blue-600">
              uma única visão.
            </span>
          </h2>

          <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
            Visualize suas receitas, despesas, metas e
            indicadores financeiros em um painel intuitivo,
            desenvolvido para facilitar sua organização.
          </p>
        </div>

        {/* Dashboard demonstrativo */}
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">

          {/* Cabeçalho */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-5 sm:px-8">

            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white">
                <Wallet size={25} aria-hidden="true" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  FinanTech AI
                </h3>

                <p className="text-xs text-slate-500 sm:text-sm">
                  Visão geral financeira
                </p>
              </div>
            </div>

            <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
              Demonstração
            </span>
          </div>

          <div className="space-y-5 bg-slate-50/70 p-4 sm:p-6 lg:p-8">

            {/* Indicadores financeiros */}
            <div className="grid gap-4 sm:grid-cols-3">
              {summaryCards.map((card) => {
                const Icon = card.icon;

                return (
                  <div
                    key={card.title}
                    className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div
                      className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${card.iconColor}`}
                    >
                      <Icon size={22} aria-hidden="true" />
                    </div>

                    <p className="text-sm font-medium text-slate-500">
                      {card.title}
                    </p>

                    <p
                      className={`mt-2 text-2xl font-bold tracking-tight ${card.valueColor}`}
                    >
                      {formatCurrency(card.value)}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Fluxo de caixa */}
            <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">

              <h3 className="text-lg font-bold text-slate-900">
                Fluxo de caixa
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Receitas e despesas — seis meses ilustrativos
              </p>

              <div className="mt-6 h-64 w-full min-w-0 sm:h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={cashFlowData}
                    margin={{
                      top: 10,
                      right: 5,
                      left: 0,
                      bottom: 0,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#e2e8f0"
                    />

                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: "#64748b" }}
                    />

                    <YAxis
                      width={45}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      tickFormatter={(value: number) =>
                        `${value / 1000}k`
                      }
                    />

                    <Tooltip
                      cursor={{ fill: "#f1f5f9" }}
                      formatter={(value) =>
                        formatCurrency(Number(value ?? 0))
                      }
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #e2e8f0",
                      }}
                    />

                    <Bar
                      dataKey="income"
                      name="Receitas"
                      fill="#2563eb"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={40}
                      isAnimationActive={false}
                    />

                    <Bar
                      dataKey="expense"
                      name="Despesas"
                      fill="#fb923c"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={40}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Legenda */}
              <div className="mt-5 flex flex-wrap justify-center gap-6 text-xs text-slate-600">
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm bg-blue-600" />
                  Receitas
                </span>

                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm bg-orange-400" />
                  Despesas
                </span>
              </div>
            </div>

            {/* Despesas e metas */}
            <div className="grid gap-5 lg:grid-cols-2">

              {/* Despesas por categoria */}
              <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

                <h3 className="text-lg font-bold text-slate-900">
                  Despesas por categoria
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Entenda para onde seu dinheiro está indo.
                </p>

                <div className="mt-5 h-56 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expenseData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={85}
                        paddingAngle={3}
                        stroke="none"
                        isAnimationActive={false}
                      >
                        {expenseData.map((item) => (
                          <Cell
                            key={item.name}
                            fill={item.color}
                          />
                        ))}
                      </Pie>

                      <Tooltip
                        formatter={(value) =>
                          formatCurrency(Number(value ?? 0))
                        }
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3">
                  {expenseData.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />

                        <span className="text-slate-600">
                          {item.name}
                        </span>
                      </div>

                      <span className="font-semibold text-slate-900">
                        {formatCurrency(item.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Metas financeiras */}
              <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <Target size={23} aria-hidden="true" />
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Metas financeiras
                    </h3>

                    <p className="text-sm text-slate-500">
                      Acompanhe suas conquistas.
                    </p>
                  </div>
                </div>

                <div className="mt-8 space-y-8">
                  {goals.map((goal) => {
                    const progress = Math.min(
                      (goal.current / goal.target) * 100,
                      100
                    );

                    return (
                      <div key={goal.name}>

                        <div className="mb-2 flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold text-slate-700">
                            {goal.name}
                          </span>

                          <span className="text-sm font-bold text-slate-900">
                            {Math.round(progress)}%
                          </span>
                        </div>

                        <div
                          role="progressbar"
                          aria-label={goal.name}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={Math.round(progress)}
                          className="h-3 overflow-hidden rounded-full bg-slate-100"
                        >
                          <div
                            className={`h-full rounded-full ${goal.color}`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>

                        <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-slate-500">
                          <span>
                            {formatCurrency(goal.current)}
                          </span>

                          <span>
                            Meta: {formatCurrency(goal.target)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50 p-4">
                  <p className="text-sm font-medium leading-relaxed text-blue-800">
                    Pequenas conquistas de hoje ajudam a
                    construir grandes objetivos amanhã.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Aviso de demonstração */}
        <p className="mt-6 text-center text-xs leading-relaxed text-slate-500 sm:text-sm">
          Demonstração ilustrativa da plataforma.
          Os valores apresentados são fictícios e não
          representam dados reais de usuários.
        </p>
      </div>
    </section>
  );
}
