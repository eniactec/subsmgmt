import { Router } from "express";
import { addDevice, getDevices, createAmcContract, getAmcContracts, addServiceVisit, getServiceVisits } from "./amc.controller";
import { authenticate, requireRole } from "../../middleware/auth";
import { validateRequest } from "../../middleware/validate";
import { z } from "zod";

const router = Router();

const deviceSchema = z.object({
  body: z.object({
    deviceType: z.enum(["Laptop", "Desktop", "Server"]),
    brand: z.string(),
    model: z.string(),
    serialNumber: z.string(),
  }),
});

const contractSchema = z.object({
  body: z.object({
    deviceId: z.string().uuid(),
    durationMonths: z.number().int().positive(),
    price: z.number().positive(),
  }),
});

const visitSchema = z.object({
  body: z.object({
    contractId: z.string().uuid(),
    visitDate: z.string(),
    notes: z.string().optional(),
  }),
});

router.post("/devices", authenticate, validateRequest(deviceSchema), addDevice);
router.get("/devices", authenticate, getDevices);

router.post("/amc-contracts", authenticate, validateRequest(contractSchema), createAmcContract);
router.get("/amc-contracts", authenticate, getAmcContracts);

router.post("/service-visits", authenticate, requireRole(["ADMIN"]), validateRequest(visitSchema), addServiceVisit);
router.get("/service-visits", authenticate, getServiceVisits);

export default router;
