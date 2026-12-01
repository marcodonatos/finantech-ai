
import { z } from "zod";

import { prisma } from "../lib/prisma";

import { Prisma } from "../generated/prisma/client";

// ==========================================
// 1. VALIDAÇÕES
// ==========================================

const contextSchema = z.object({
  userId: z.uuid(),

  currentMonth: z.string().regex(
    /^[1-9]\d{3}-(0[1-9]|1[0-2])$/
  ),
});

// ==========================================
// 2. FUNÇÕES FINANCEIRAS
// ==========================================

type Decimal = Prisma.Decimal;

const zero = () => new Prisma.Decimal(0);

const decimal = (
  value: string | number | Decimal
): Decimal => {
  const result = new Prisma.Decimal(value);

  if (!result.isFinite()) {
    throw new Error("Valor financeiro inválido.");
  }

  return result;
};

const currency = (value: Decimal): string =>
  value.toDecimalPlaces(2).toNumber().toLocaleString(
    "pt-BR",
    {
      style: "currency",
      currency: "BRL",
    }
  );

const percentage = (value: Decimal): string =>
  `${value.toFixed(2)}%`;

function nonNegative(value: Decimal): Decimal {
  return value.lessThan(0) ? zero() : value;
}

function calculatePercentage(
  value: Decimal,
  total: Decimal
): Decimal | null {
  if (total.lessThanOrEqualTo(0)) {
    return null;
  }

  return value.dividedBy(total).times(100);
}

// ==========================================
// 3. CONTEXTO FINANCEIRO
// ==========================================

export async function getAdditionalFinancialContext(
  userId: string,
  currentMonth: string
) {
  const parsed = contextSchema.safeParse({
    userId,
    currentMonth,
  });

  if (!parsed.success) {
    throw new Error(
      "Parâmetros do contexto financeiro inválidos."
    );
  }

  const [year, month] = currentMonth
    .split("-")
    .map(Number);

  const monthStart = new Date(
    Date.UTC(year, month - 1, 1)
  );

  const nextMonthStart = new Date(
    Date.UTC(year, month, 1)
  );

  // ========================================
  // 4. CONSULTAS AO POSTGRESQL
  // ========================================

  const [
    goals,
    investments,
    budgets,
    monthlyExpenses,
  ] = await Promise.all([
    prisma.goal.findMany({
      where: { userId },

      orderBy: [
        { createdAt: "asc" },
        { id: "asc" },
      ],

      select: {
        targetAmount: true,
        currentAmount: true,
        deadline: true,
      },
    }),

    prisma.investment.findMany({
      where: { userId },

      select: {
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

      orderBy: {
        category: "asc",
      },

      select: {
        category: true,
        limit: true,
      },
    }),

    prisma.transaction.groupBy({
      by: ["category"],

      where: {
        userId,

        type: "expense",

        date: {
          gte: monthStart,
          lt: nextMonthStart,
        },
      },

      _sum: {
        amount: true,
      },
    }),
  ]);

  // ========================================
  // 5. METAS FINANCEIRAS
  // ========================================

  let totalGoalsTarget = zero();
  let totalGoalsSaved = zero();
  let totalGoalsRemaining = zero();

  const goalsSummary = goals.map((goal, index) => {
    const target = decimal(goal.targetAmount);
    const current = decimal(goal.currentAmount);

    const remaining = nonNegative(
      target.minus(current)
    );

    const progress =
      calculatePercentage(current, target) ?? zero();

    totalGoalsTarget = totalGoalsTarget.plus(target);

    totalGoalsSaved = totalGoalsSaved.plus(current);

    totalGoalsRemaining =
      totalGoalsRemaining.plus(remaining);

    return {
      name: `Meta ${index + 1}`,

      targetAmount: currency(target),

      currentAmount: currency(current),

      remainingAmount: currency(remaining),

      progress: percentage(progress),

      deadline:
        goal.deadline?.toISOString().slice(0, 10) ??
        null,

      completed:
        target.greaterThan(0) &&
        current.greaterThanOrEqualTo(target),
    };
  });

  // ========================================
  // 6. INVESTIMENTOS
  // ========================================

  let totalInvested = zero();
  let totalCurrentValue = zero();

  const investmentsByCategory =
    new Map<string, Decimal>();

  for (const investment of investments) {
    const quantity = decimal(investment.quantity);

    const averagePrice = decimal(
      investment.averagePrice
    );

    const currentPrice = decimal(
      investment.currentPrice
    );

    const invested = quantity.times(averagePrice);

    const currentValue = quantity.times(currentPrice);

    totalInvested = totalInvested.plus(invested);

    totalCurrentValue =
      totalCurrentValue.plus(currentValue);

    const categoryValue =
      investmentsByCategory.get(
        investment.category
      ) ?? zero();

    investmentsByCategory.set(
      investment.category,
      categoryValue.plus(currentValue)
    );
  }

  const totalProfit =
    totalCurrentValue.minus(totalInvested);

  const totalReturn = calculatePercentage(
    totalProfit,
    totalInvested
  );

  const investmentDistribution = Array.from(
    investmentsByCategory.entries()
  )
    .sort((a, b) => b[1].comparedTo(a[1]))
    .map(([category, value]) => {
      const allocation = calculatePercentage(
        value,
        totalCurrentValue
      );

      return {
        category,

        value: currency(value),

        allocation:
          allocation === null
            ? null
            : percentage(allocation),
      };
    });

  // ========================================
  // 7. DESPESAS POR CATEGORIA
  // ========================================

  const expensesByCategory =
    new Map<string, Decimal>();

  for (const expense of monthlyExpenses) {
    expensesByCategory.set(
      expense.category,

      decimal(expense._sum.amount ?? 0)
    );
  }

  // ========================================
  // 8. ORÇAMENTOS
  // ========================================

  let totalBudgetLimit = zero();
  let totalBudgetSpent = zero();

  const budgetsSummary = budgets.map((budget) => {
    const limit = decimal(budget.limit);

    const spent =
      expensesByCategory.get(budget.category) ??
      zero();

    const remaining = limit.minus(spent);

    const usage = calculatePercentage(
      spent,
      limit
    );

    totalBudgetLimit = totalBudgetLimit.plus(limit);

    totalBudgetSpent = totalBudgetSpent.plus(spent);

    let status = "Dentro do limite";

    if (spent.greaterThan(limit)) {
      status = "Limite ultrapassado";
    } else if (spent.equals(limit)) {
      status = "Limite atingido";
    } else if (
      usage !== null &&
      usage.greaterThanOrEqualTo(80)
    ) {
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

  // ========================================
  // 9. CONTEXTO CONSOLIDADO
  // ========================================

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
        totalBudgetLimit.minus(totalBudgetSpent)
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
