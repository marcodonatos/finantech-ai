
import Stripe from "stripe";

import {
  getStripeConfig,
} from "../config/stripeConfig";

let stripeClient: Stripe | null = null;

export function getStripe(): Stripe {
  if (stripeClient) {
    return stripeClient;
  }

  const config = getStripeConfig();

  stripeClient = new Stripe(config.secretKey, {
    maxNetworkRetries: 2,
    timeout: 20_000,
  });

  return stripeClient;
}
