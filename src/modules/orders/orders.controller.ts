import { Request, Response } from "express";
import asyncHandler from "express-async-handler";
import prisma from "../../config/prisma";
import { razorpay } from "../../config/razorpay";
import { generateLicenseKey } from "../../utils/helpers";
import { Role } from "@prisma/client";

export const getProducts = asyncHandler(async (req: Request, res: Response) => {
  const products = await prisma.product.findMany();
  res.status(200).json(products);
});

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const { name, description, price, type } = req.body;
  const product = await prisma.product.create({
    data: { name, description, price, type },
  });
  res.status(201).json(product);
});

export const createOrder = asyncHandler(async (req: Request, res: Response) => {
  const { items } = req.body; // Array of { productId, quantity }
  const userId = req.user!.id;

  let totalAmount = 0;
  const orderItemsData = [];

  for (const item of items) {
    const product = await prisma.product.findUnique({ where: { id: item.productId } });
    if (!product) continue;
    
    const amount = product.price * item.quantity;
    totalAmount += amount;
    orderItemsData.push({
      productId: product.id,
      quantity: item.quantity,
      price: product.price,
    });
  }

  if (orderItemsData.length === 0) {
    res.status(400).json({ message: "Invalid items" });
    return;
  }

  // Create razorpay order
  let paymentId = null;
  try {
     const rzpOrder = await razorpay.orders.create({
        amount: totalAmount * 100, // paise
        currency: "INR",
        receipt: `rcpt_${userId}_${Date.now()}`,
     });
     paymentId = rzpOrder.id; // razorpay order id
  } catch(error) {
     console.error("Failed to create razorpay order", error);
  }
  
  const order = await prisma.order.create({
    data: {
      userId,
      totalAmount,
      status: "PENDING",
      paymentId, // Will hold razorpay order id initially
      orderItems: {
        create: orderItemsData,
      },
    },
    include: { orderItems: true }
  });

  res.status(201).json(order);
});

export const getOrders = asyncHandler(async (req: Request, res: Response) => {
  const orders = await prisma.order.findMany({
    where: req.user!.role === Role.ADMIN ? {} : { userId: req.user!.id },
    include: { orderItems: { include: { product: true } } },
  });
  res.status(200).json(orders);
});

export const getLicenses = asyncHandler(async (req: Request, res: Response) => {
  const licenses = await prisma.license.findMany({
    where: req.user!.role === Role.ADMIN ? {} : { userId: req.user!.id },
    include: { product: true },
  });
  res.status(200).json(licenses);
});
