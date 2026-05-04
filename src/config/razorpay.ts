import Razorpay from "razorpay";
import { env } from "./env";

if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
  console.warn("Razorpay keys are missing. Payments will not work.");
}

export const razorpay = new Razorpay({
  key_id: env.RAZORPAY_KEY_ID || "dummy",
  key_secret: env.RAZORPAY_KEY_SECRET || "dummy",
});
