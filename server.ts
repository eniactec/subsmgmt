import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import path from "path";
import { createServer as createViteServer } from "vite";
import { env } from "./src/config/env";
import logger from "./src/config/logger";
import { errorHandler } from "./src/middleware/error";

// Routes
import authRoutes from "./src/modules/auth/auth.routes";
import subRoutes from "./src/modules/subscription/subscription.routes";
import orderRoutes from "./src/modules/orders/orders.routes";
import amcRoutes from "./src/modules/amc/amc.routes";
import paymentRoutes from "./src/modules/payment/payment.routes";

// Cron
import { startReminderCron } from "./src/modules/reminder/reminder.service";

async function startServer() {
  const app = express();
  const PORT = env.PORT;

  // Security & Utility Middlewares
  app.use(helmet());
  app.use(cors());
  app.use(express.json()); // For webhooks, sometimes express.raw is better, but doing it global here for boilerplate

  // Rate Limiting
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, 
    max: 100, 
  });
  app.use("/api", limiter);

  // API Routes
  app.use("/api/auth", authRoutes);
  app.use("/api", subRoutes);
  app.use("/api", orderRoutes);
  app.use("/api", amcRoutes);
  app.use("/api", paymentRoutes);

  // Healthcheck
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Start Cron
  startReminderCron();

  // Vite Middleware for Frontend dev (if needed by AI Studio framework)
  if (process.env.NODE_ENV !== "production") {
    try {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } catch (e) {
      logger.error("Vite setup failed", e);
    }
  } else {
    // Production serving of frontend
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Error Handling (Must be last)
  app.use(errorHandler);

  app.listen(PORT, () => {
    logger.info(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
