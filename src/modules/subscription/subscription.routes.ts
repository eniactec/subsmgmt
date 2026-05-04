import { Router } from "express";
import { getPlans, createPlan, createSubscription, getSubscriptions, cancelSubscription } from "./subscription.controller";
import { authenticate, requireRole } from "../../middleware/auth";
import { validateRequest } from "../../middleware/validate";
import { z } from "zod";

const router = Router();

const createPlanSchema = z.object({
  body: z.object({
    name: z.string(),
    description: z.string().optional(),
    price: z.number().positive(),
    billingCycle: z.enum(["DAILY", "MONTHLY", "YEARLY"]),
  }),
});

const createSubscriptionSchema = z.object({
  body: z.object({
    planId: z.string().uuid(),
    addressId: z.string().uuid().optional(),
  }),
});

router.get("/plans", getPlans);
router.post("/plans", authenticate, requireRole(["ADMIN"]), validateRequest(createPlanSchema), createPlan);

router.post("/subscriptions", authenticate, validateRequest(createSubscriptionSchema), createSubscription);
router.get("/subscriptions", authenticate, getSubscriptions);
router.patch("/subscriptions/:id/cancel", authenticate, cancelSubscription);

export default router;
