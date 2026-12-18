import Stripe from "stripe";
import config from "../config";

export const stripe = new Stripe(config.stripe_secret_key || "YOUR_STRIPE_SECRET_KEY", {
  apiVersion: "2026-08-26.dahlia",
});