import { Request, Response } from "express";
import asyncHandler from "express-async-handler";
import prisma from "../../config/prisma";
import { verifyWebhookSignature, generateLicenseKey } from "../../utils/helpers";
import { env } from "../../config/env";
import logger from "../../config/logger";

export const handleWebhook = asyncHandler(async (req: Request, res: Response) => {
  const signature = req.headers["x-razorpay-signature"] as string;
  const payload = JSON.stringify(req.body);

  if (!verifyWebhookSignature(payload, signature, env.RAZORPAY_WEBHOOK_SECRET)) {
    res.status(400).json({ message: "Invalid signature" });
    return;
  }

  const { event, payload: evtPayload } = req.body;
  logger.info(`Webhook received: ${event}`);

  switch (event) {
    case "payment.captured":
       const paymentEntity = evtPayload.payment.entity;
       const orderId = paymentEntity.order_id;
       
       // Handle Order Payments
       if (orderId) {
          const amcPayment = await prisma.payment.findUnique({ where: { razorpayPaymentId: orderId } });
          if (amcPayment && amcPayment.amcContractId) {
             await prisma.payment.update({
               where: { id: amcPayment.id },
               data: { status: "SUCCESS" }
             });
          } else {
             const order = await prisma.order.findFirst({ where: { paymentId: orderId }, include: { orderItems: true } });
             if (order) {
               await prisma.order.update({ where: { id: order.id }, data: { status: "SUCCESS" } });
               
               // Generate licenses for digital products
               for (const item of order.orderItems) {
                   const product = await prisma.product.findUnique({ where: { id: item.productId } });
                   if (product && product.type === "DIGITAL") {
                      for(let i = 0; i < item.quantity; i++) {
                         const lKey = generateLicenseKey();
                         const license = await prisma.license.create({
                            data: {
                              productId: product.id,
                              userId: order.userId,
                              licenseKey: lKey,
                              expiryDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)) // 1 year expiry default
                            }
                         });
                         
                         // Schedule reminder
                         const reminderDate = new Date(license.expiryDate!);
                         reminderDate.setDate(reminderDate.getDate() - 3);

                         await prisma.reminder.create({
                            data: {
                              userId: order.userId,
                              type: "LICENSE",
                              referenceId: license.id,
                              scheduledAt: reminderDate
                            }
                         });
                      }
                   }
               }
             }
          }
       }
       break;

    case "subscription.charged":
       const subId = evtPayload.subscription.entity.id;
       const dbSub = await prisma.subscription.findUnique({ where: { razorpaySubscriptionId: subId } });
       if (dbSub) {
          await prisma.payment.create({
             data: {
               userId: dbSub.userId,
               subscriptionId: dbSub.id,
               amount: evtPayload.payment.entity.amount / 100,
               razorpayPaymentId: evtPayload.payment.entity.id,
               status: "SUCCESS"
             }
          });
       }
       break;
       
    case "subscription.cancelled":
       const cancelSubId = evtPayload.subscription.entity.id;
       await prisma.subscription.updateMany({
         where: { razorpaySubscriptionId: cancelSubId },
         data: { status: "CANCELLED" }
       });
       break;

    case "payment.failed":
       logger.error(`Payment failed: ${evtPayload.payment.entity.id}`);
       break;
  }

  res.status(200).json({ status: "ok" });
});

export const getPayments = asyncHandler(async (req: Request, res: Response) => {
   const payments = await prisma.payment.findMany({
      where: req.user!.role === "ADMIN" ? {} : { userId: req.user!.id }
   });
   res.status(200).json(payments);
});
