import cron from "node-cron";
import nodemailer from "nodemailer";
import prisma from "../../config/prisma";
import logger from "../../config/logger";
import { env } from "../../config/env";

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },
});

const sendEmail = async (to: string, subject: string, html: string) => {
  try {
    if (!env.SMTP_HOST) {
      logger.info(`Mock Email to ${to}: ${subject}`);
      return;
    }
    await transporter.sendMail({
      from: env.FROM_EMAIL,
      to,
      subject,
      html,
    });
  } catch (error) {
    logger.error("Error sending email", error);
  }
};

export const startReminderCron = () => {
  // Run daily at midnight
  cron.schedule("0 0 * * *", async () => {
    logger.info("Running reminder cron job");
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    try {
      const pendingReminders = await prisma.reminder.findMany({
        where: {
          sent: false,
          scheduledAt: {
            gte: today,
            lt: tomorrow,
          },
        },
        include: { user: true },
      });

      for (const reminder of pendingReminders) {
        let subject = "TechServe Reminder";
        let html = `<p>Hello ${reminder.user.name},</p>`;

        switch (reminder.type) {
          case "SUBSCRIPTION":
            subject = "TechServe: Subscription Renewal Reminder";
        html += `<p>Your subscription is set to renew in 3 days. Please ensure your payment method is up to date.</p>`;
            break;
          case "LICENSE":
            subject = "TechServe: License Expiry Reminder";
        html += `<p>Your digital license is expiring in 3 days. Renew now to avoid interruption.</p>`;
            break;
          case "AMC":
            subject = "TechServe: AMC Contract Expiry Reminder";
        html += `<p>Your Annual Maintenance Contract is expiring in 7 days. Please renew to continue receiving services.</p>`;
            break;
        }

        html += `<br/><p>Best regards,<br/>The TechServe Team (A Speedcart Brand)</p>`;

        await sendEmail(reminder.user.email, subject, html);

        await prisma.reminder.update({
          where: { id: reminder.id },
          data: { sent: true },
        });

        logger.info(`Sent ${reminder.type} reminder to ${reminder.user.email}`);
      }
    } catch (error) {
      logger.error("Reminder cron job failed", error);
    }
  });
};
