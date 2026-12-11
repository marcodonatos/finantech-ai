
export const SUBSCRIPTION_CONFIG = {
  currency: "BRL",

  checkoutEnabled: false,

  plans: {
    FREE: {
      id: "FREE",
      name: "FinanTech Free",
      monthlyPriceInCents: 0,
      aiLimits: {
        requestsPerDay: 5,
        requestsPerMonth: 50,
      },

      features: {
        financialDashboard: true,
        transactions: true,
        budgets: true,
        goals: true,
        investments: true,
        marketIndicators: true,
        financialAlerts: true,
        dataExport: true,

        aiAssistant: false,
        advancedReports: false,
        advancedInsights: false,
        advancedPlanning: false,
        prioritySupport: false,
      },
    },

    PREMIUM: {
      id: "PREMIUM",
      name: "FinanTech Premium",
      monthlyPriceInCents: 1990,
      aiLimits: {
        requestsPerDay: 30,
        requestsPerMonth: 500,
      },

      features: {
        financialDashboard: true,
        transactions: true,
        budgets: true,
        goals: true,
        investments: true,
        marketIndicators: true,
        financialAlerts: true,
        dataExport: true,

        aiAssistant: true,
        advancedReports: true,
        advancedInsights: true,
        advancedPlanning: true,
        prioritySupport: true,
      },
    },
  },
} as const;

export type SubscriptionPlan =
  keyof typeof SUBSCRIPTION_CONFIG.plans;

export type SubscriptionFeature =
  keyof typeof SUBSCRIPTION_CONFIG.plans.FREE.features;
