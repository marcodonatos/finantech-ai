
import { useContext } from "react";

import {
  SubscriptionContext,
} from "../contexts/SubscriptionContext";

export function useSubscription() {
  const context = useContext(
    SubscriptionContext
  );

  if (!context) {
    throw new Error(
      "useSubscription deve ser utilizado dentro de SubscriptionProvider."
    );
  }

  return context;
}
