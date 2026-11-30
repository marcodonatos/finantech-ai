
import { prisma } from "../lib/prisma";

const currency = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const percentage = (value: number) =>
  `${value.toFixed(2)}%`;

export async function getAdditionalFinancialContext(
  userId: string,
  currentMonth: string
) {
  const [year, month] = currentMonth
    .split("-")
    .map(Number);

  const monthStart = new Date(
    Date.UTC(year, month - 1, 1)
  );

  const nextMonthStart = new Date(
    Date.UTC(year, month, 1)
  );

  // Consultas executadas em paralelo
  const [
    goals,
    investments,
    budgets,
    monthlyExpenses,
  ] = await Promise.all([
    prisma.goal.findMany({
      where: { userId },
      select: {
        title: true,
        targetAmount: true,
        currentAmount: true,
        deadline: true,
      },
    }),

    prisma.investment.findMany({
      where: { userId },
      select: {
        name: true,
        ticker: true,
        category: true,
        quantity: true,
        averagePrice: true,
        currentPrice: true,
      },
    }),

    prisma.budget.findMany({
      where: {
        userId,
        month: currentMonth,
      },
      select: {
        category: true,
        limit: true,
      },
    }),

    prisma.transaction.findMany({
      where: {
        userId,
        type: "expense",
        date: {
          gte: monthStart,
          lt: nextMonthStart,
        },
      },
      select: {
        category: true,
        amount: true,
      },
    }),
  ]);

  // =========================
  // METAS FINANCEIRAS
  // =========================

  const goalsSummary = goals.map((goal, index) => {
    const target = Number(goal.targetAmount);
    const current = Number(goal.currentAmount);

    const remaining = Math.max(
      target - current,
      0
    );

    const progress =
      target > 0
        ? (current / target) * 100
        : 0;

    return {
      name: `Meta ${index + 1}`,
      targetAmount: currency(target),
      currentAmount: currency(current),
      remainingAmount: currency(remaining),
      progress: percentage(progress),
      deadline:
        goal.deadline?.toISOString().slice(0, 10) ??
        null,
      completed: target > 0 && current >= target,
    };
  });

  const totalGoalsTarget = goals.reduce(
    (total, goal) =>
      total + Number(goal.targetAmount),
    0
  );

  const totalGoalsSaved = goals.reduce(
    (total, goal) =>
      total + Number(goal.currentAmount),
    0
  );

  const totalGoalsRemaining = goals.reduce(
    (total, goal) =>
      total +
      Math.max(
        Number(goal.targetAmount) -
          Number(goal.currentAmount),
        0
      ),
    0
  );

  // =========================
  // INVESTIMENTOS
  // =========================

  let totalInvested = 0;
  let totalCurrentValue = 0;

  const investmentsByCategory = new Map<
    string,
    number
  >();

  for (const investment of investments) {
    const quantity = Number(investment.quantity);

    const invested =
      quantity * Number(investment.averagePrice);

    const currentValue =
      quantity * Number(investment.currentPrice);

    totalInvested += invested;
    totalCurrentValue += currentValue;

    investmentsByCategory.set(
      investment.category,
      (investmentsByCategory.get(
        investment.category
      ) ?? 0) + currentValue
    );
  }

  const totalProfit =
    totalCurrentValue - totalInvested;

  const totalReturn =
    totalInvested > 0
      ? (totalProfit / totalInvested) * 100
      : null;

  const investmentDistribution = Array.from(
    investmentsByCategory.entries()
  )
    .sort((a, b) => b[1] - a[1])
    .map(([category, value]) => ({
      category,
      value: currency(value),
      allocation:
        totalCurrentValue > 0
          ? percentage(
              (value / totalCurrentValue) * 100
            )
          : null,
    }));

  // =========================
  // ORÇAMENTOS
  // =========================

  const expensesByCategory = new Map<
    string,
    number
  >();

  for (const expense of monthlyExpenses) {
    expensesByCategory.set(
      expense.category,
      (expensesByCategory.get(
        expense.category
      ) ?? 0) + Number(expense.amount)
    );
  }

  const budgetsSummary = budgets.map((budget) => {
    const limit = Number(budget.limit);

    const spent =
      expensesByCategory.get(budget.category) ?? 0;

    const remaining = limit - spent;

    const usage =
      limit > 0
        ? (spent / limit) * 100
        : null;

    let status = "Dentro do limite";

    if (spent > limit) {
      status = "Limite ultrapassado";
    } else if (spent === limit) {
      status = "Limite atingido";
    } else if (usage !== null && usage >= 80) {
      status = "Próximo do limite";
    }

    return {
      category: budget.category,
      limit: currency(limit),
      spent: currency(spent),
      remaining: currency(remaining),
      usage:
        usage === null
          ? null
          : percentage(usage),
      status,
    };
  });

  const totalBudgetLimit = budgets.reduce(
    (total, budget) =>
      total + Number(budget.limit),
    0
  );

  const totalBudgetSpent = budgets.reduce(
    (total, budget) =>
      total +
      (expensesByCategory.get(
        budget.category
      ) ?? 0),
    0
  );

  // =========================
  // CONTEXTO CONSOLIDADO
  // =========================

  return {
    goals: {
      count: goals.length,

      completed: goalsSummary.filter(
        (goal) => goal.completed
      ).length,

      totalTarget: currency(totalGoalsTarget),

      totalSaved: currency(totalGoalsSaved),

      totalRemaining: currency(
        totalGoalsRemaining
      ),

      items: goalsSummary,
    },

    investments: {
      count: investments.length,

      totalInvested: currency(totalInvested),

      currentValue: currency(totalCurrentValue),

      profitOrLoss: currency(totalProfit),

      returnPercentage:
        totalReturn === null
          ? null
          : percentage(totalReturn),

      distribution: investmentDistribution,

      note:
        "Valores calculados com os preços cadastrados " +
        "pelo usuário. Não representam necessariamente " +
        "cotações em tempo real. A valorização não " +
        "considera dividendos, taxas ou impostos.",
    },

    budgets: {
      period: currentMonth,

      count: budgets.length,

      totalLimit: currency(totalBudgetLimit),

      totalSpent: currency(totalBudgetSpent),

      totalRemaining: currency(
        totalBudgetLimit - totalBudgetSpent
      ),

      exceeded: budgetsSummary.filter(
        (budget) =>
          budget.status === "Limite ultrapassado"
      ).length,

      items: budgetsSummary,

      note:
        "Considera somente despesas das categorias " +
        "que possuem orçamento cadastrado neste mês.",
    },
  };
}
