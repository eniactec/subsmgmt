import { Request, Response } from "express";
import asyncHandler from "express-async-handler";
import prisma from "../../config/prisma";
import { razorpay } from "../../config/razorpay";
import { Role } from "@prisma/client";

export const getPlans = asyncHandler(async (req: Request, res: Response) => {
  const plans = await prisma.plan.findMany();
  res.status(200).json(plans);
});

export const createPlan = asyncHandler(async (req: Request, res: Response) => {
  const { name, description, price, billingCycle } = req.body;

  // Ideally, create plan in Razorpay as well
  let razorpayPlanId = null;
  try {
    const rzpPlan = await razorpay.plans.create({
      period: billingCycle.toLowerCase(),
      interval: 1,
      item: {
        name,
        description: description || name,
        amount: price * 100, // in paise
        currency: "INR",
      },
    });
    razorpayPlanId = rzpPlan.id;
  } catch (error) {
    console.error("Failed to create Razorpay Plan", error);
  }

  const plan = await prisma.plan.create({
    data: {
      name,
      description,
      price,
      billingCycle,
      razorpayPlanId,
    },
  });

  res.status(201).json(plan);
});

export const createSubscription = asyncHandler(async (req: Request, res: Response) => {
  const { planId, addressId } = req.body;
  const userId = req.user!.id;

  const plan = await prisma.plan.findUnique({ where: { id: planId } });
  if (!plan) {
    res.status(404).json({ message: "Plan not found" });
    return;
  }

  // Create sub in Razorpay
  let razorpaySubscriptionId = null;
  if (plan.razorpayPlanId) {
     const rzpSub = await razorpay.subscriptions.create({
       plan_id: plan.razorpayPlanId,
       customer_notify: 1,
       total_count: plan.billingCycle === "YEARLY" ? 10 : 120, // Example limits
     });
     razorpaySubscriptionId = rzpSub.id;
  }

  const now = new Date();
  
  const subscription = await prisma.subscription.create({
    data: {
      userId,
      planId,
      addressId,
      razorpaySubscriptionId,
      startDate: now,
      status: "ACTIVE",
    },
  });

  // Track reminder
  const reminderDate = new Date();
  if (plan.billingCycle === "MONTHLY") {
      reminderDate.setDate(now.getDate() + 30 - 3);
  } else if (plan.billingCycle === "YEARLY") {
      reminderDate.setDate(now.getDate() + 365 - 3);
  }

  await prisma.reminder.create({
    data: {
      userId,
      type: "SUBSCRIPTION",
      referenceId: subscription.id,
      scheduledAt: reminderDate,
    }
  });

  res.status(201).json(subscription);
});

export const getSubscriptions = asyncHandler(async (req: Request, res: Response) => {
  const subscriptions = await prisma.subscription.findMany({
    where: req.user!.role === Role.ADMIN ? {} : { userId: req.user!.id },
    include: { plan: true },
  });
  
  res.status(200).json(subscriptions);
});

export const cancelSubscription = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const subscription = await prisma.subscription.findUnique({ where: { id } });

  if (!subscription) {
    res.status(404).json({ message: "Subscription not found" });
    return;
  }

  if (subscription.userId !== req.user!.id && req.user!.role !== Role.ADMIN) {
    res.status(403).json({ message: "Forbidden" });
    return;
  }

  if (subscription.razorpaySubscriptionId) {
    try {
      await razorpay.subscriptions.cancel(subscription.razorpaySubscriptionId);
    } catch(err) {
      console.error("Razorpay cancellation failed");
    }
  }

  await prisma.subscription.update({
    where: { id },
    data: { status: "CANCELLED" },
  });

  res.status(200).json({ message: "Subscription cancelled successfully" });
});
