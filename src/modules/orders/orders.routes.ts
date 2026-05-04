import { Router } from "express";
import { getProducts, createProduct, createOrder, getOrders, getLicenses } from "./orders.controller";
import { authenticate, requireRole } from "../../middleware/auth";
import { validateRequest } from "../../middleware/validate";
import { z } from "zod";

const router = Router();

const createProductSchema = z.object({
  body: z.object({
    name: z.string(),
    description: z.string().optional(),
    price: z.number().positive(),
    type: z.enum(["DIGITAL"]).optional(),
  }),
});

const createOrderSchema = z.object({
  body: z.object({
    items: z.array(z.object({
      productId: z.string().uuid(),
      quantity: z.number().int().positive(),
    })).min(1),
  }),
});

router.get("/products", getProducts);
router.post("/products", authenticate, requireRole(["ADMIN"]), validateRequest(createProductSchema), createProduct);

router.post("/orders", authenticate, validateRequest(createOrderSchema), createOrder);
router.get("/orders", authenticate, getOrders);

router.get("/licenses", authenticate, getLicenses);

export default router;
