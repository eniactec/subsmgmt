import { Request, Response } from "express";
import asyncHandler from "express-async-handler";
import prisma from "../../config/prisma";
import { razorpay } from "../../config/razorpay";
import { Role } from "@prisma/client";

export const addDevice = asyncHandler(async (req: Request, res: Response) => {
  const { deviceType, brand, model, serialNumber } = req.body;
  const userId = req.user!.id;

  const device = await prisma.device.create({
    data: { userId, deviceType, brand, model, serialNumber },
  });

  res.status(201).json(device);
});

export const getDevices = asyncHandler(async (req: Request, res: Response) => {
  const devices = await prisma.device.findMany({
    where: req.user!.role === Role.ADMIN ? {} : { userId: req.user!.id },
  });
  res.status(200).json(devices);
});

export const createAmcContract = asyncHandler(async (req: Request, res: Response) => {
  const { deviceId, durationMonths, price } = req.body;
  const userId = req.user!.id;

  const device = await prisma.device.findUnique({ where: { id: deviceId } });
  if (!device || (device.userId !== userId && req.user!.role !== Role.ADMIN)) {
    res.status(403).json({ message: "Invalid device" });
    return;
  }

  const startDate = new Date();
  const endDate = new Date();
  endDate.setMonth(endDate.getMonth() + durationMonths);

  const contract = await prisma.aMCContract.create({
    data: {
      userId,
      deviceId,
      startDate,
      endDate,
      price,
      status: "ACTIVE", // Usually pending until paid, but simplified here
    },
  });

  // Track reminder for renewal
  const reminderDate = new Date(endDate);
  reminderDate.setDate(reminderDate.getDate() - 7); // 7 days before expiry

  await prisma.reminder.create({
    data: {
      userId,
      type: "AMC",
      referenceId: contract.id,
      scheduledAt: reminderDate,
    }
  });

  // Create Razorpay Order
  let paymentId = null;
  try {
     const rzpOrder = await razorpay.orders.create({
        amount: price * 100,
        currency: "INR",
        receipt: `amc_${contract.id}`,
     });
     
     // Store payment intent
     await prisma.payment.create({
        data: {
           userId,
           amcContractId: contract.id,
           amount: price,
           status: "PENDING",
           razorpayPaymentId: rzpOrder.id
        }
     })
  } catch(err) {
     console.error("Failed creating razorpay amc order");
  }

  res.status(201).json(contract);
});

export const getAmcContracts = asyncHandler(async (req: Request, res: Response) => {
  const contracts = await prisma.aMCContract.findMany({
    where: req.user!.role === Role.ADMIN ? {} : { userId: req.user!.id },
    include: { device: true },
  });
  res.status(200).json(contracts);
});

export const addServiceVisit = asyncHandler(async (req: Request, res: Response) => {
  const { contractId, visitDate, notes } = req.body;
  
  // Verify contract
  const contract = await prisma.aMCContract.findUnique({ where: { id: contractId } });
  if (!contract) {
    res.status(404).json({ message: "Contract not found" });
    return;
  }
  
  const visit = await prisma.serviceVisit.create({
    data: { contractId, visitDate: new Date(visitDate), notes },
  });
  
  res.status(201).json(visit);
});

export const getServiceVisits = asyncHandler(async (req: Request, res: Response) => {
  // If customer, fetch visits for their contracts
  let whereClause = {};
  if (req.user!.role !== Role.ADMIN) {
     const contracts = await prisma.aMCContract.findMany({ where: { userId: req.user!.id }});
     const contractIds = contracts.map(c => c.id);
     whereClause = { contractId: { in: contractIds } };
  }
  
  const visits = await prisma.serviceVisit.findMany({ where: whereClause, include: { contract: true } });
  res.status(200).json(visits);
});
