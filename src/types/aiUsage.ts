import type { SubscriptionPlan } from "./subscription";

export interface AIUsageCounter {
  used: number;
  limit: number;
  remaining: number;
}

export interface AIUsage {
  plan: SubscriptionPlan;
  timezone: string;
  daily: AIUsageCounter;
  monthly: AIUsageCounter;
}

export interface AIUsageResponse extends AIUsage {
  assistantEnabled: boolean;
}