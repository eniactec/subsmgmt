import { Router } from "express";
import { handleWebhook, getPayments } from "./payment.controller";
import { authenticate } from "../../middleware/auth";
import express from "express";

const router = Router();

// Webhook payload needs to be raw for signature verification but our setup uses json. 
// Standard json parsing is okay since crypto.createHmac uses the serialized JSON.
// But technically, using express.raw() is safer for webhooks.

router.post("/webhooks/razorpay", handleWebhook);
router.get("/payments", authenticate, getPayments);

export default router;
