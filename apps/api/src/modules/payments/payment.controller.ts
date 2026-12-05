
import type { Request, Response } from "express";

import { createPaymentSchema } from "./payment.validation.js";
import { createPayment } from "./payment.service.js";

export async function createPaymentController(
  req: Request,
  res: Response
) {
  try {
    const validation = createPaymentSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment data",
        errors: validation.error.issues,
      });
    }

    const payment = await createPayment(validation.data);

    return res.status(201).json({
      success: true,
      message: "Payment recorded successfully",
      data: payment,
    });
  } catch (error) {
    console.error("Create payment error:", error);

    if (error instanceof Error) {
      if (
        error.message === "Sale not found" ||
        error.message === "Payment exceeds pending amount"
      ) {
        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }
    }

    return res.status(500).json({
      success: false,
      message: "Failed to record payment",
    });
  }
}
