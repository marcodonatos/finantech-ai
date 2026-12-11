
export type SubscriptionPlan =
  | "FREE"
  | "PREMIUM";

export type SubscriptionStatus =
  | "ACTIVE"
  | "PENDING"
  | "PAST_DUE"
  | "CANCELED"
  | "EXPIRED";

// ==========================================
// PERMISSÕES DOS PLANOS
// ==========================================

export interface SubscriptionFeatures {
  financialDashboard: boolean;
  transactions: boolean;
  budgets: boolean;
  goals: boolean;
  investments: boolean;
  marketIndicators: boolean;
  financialAlerts: boolean;
  dataExport: boolean;

  aiAssistant: boolean;
  advancedReports: boolean;
  advancedInsights: boolean;
  advancedPlanning: boolean;
  prioritySupport: boolean;
}

export type SubscriptionFeature =
  keyof SubscriptionFeatures;

// ==========================================
// ASSINATURA DO USUÁRIO
// ==========================================

export interface Subscription {
  plan: SubscriptionPlan;

  registeredPlan: SubscriptionPlan;

  status: SubscriptionStatus;

  name: string;

  isPremium: boolean;

  monthlyPriceInCents: number;

  currency: "BRL";

  currentPeriodStart: string | null;

  currentPeriodEnd: string | null;

  cancelAtPeriodEnd: boolean;

  canceledAt: string | null;

  features: SubscriptionFeatures;

  checkoutEnabled: boolean;
}

// ==========================================
// PLANOS DISPONÍVEIS
// ==========================================

export interface AvailablePlan {
  id: SubscriptionPlan;

  name: string;

  monthlyPriceInCents: number;

  features: SubscriptionFeatures;

  available: boolean;
}

export interface SubscriptionPlansResponse {
  currency: "BRL";

  checkoutEnabled: boolean;

  plans: AvailablePlan[];
}
