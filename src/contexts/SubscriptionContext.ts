
import { createContext } from "react";

import type {
  Subscription,
  SubscriptionPlan,
  SubscriptionFeature,
} from "../types/subscription";

export interface SubscriptionContextType {
  subscription: Subscription | null;

  plan: SubscriptionPlan | null;

  isPremium: boolean;

  loading: boolean;

  error: string | null;

  refreshSubscription: () => Promise<void>;

  hasFeature: (
    feature: SubscriptionFeature
  ) => boolean;
}

export const SubscriptionContext =
  createContext<SubscriptionContextType | null>(
    null
  );

  