import type { Request, Response } from "express";
import { createProduct } from "../services/product.service.js";

export const createProductController = async (
  req: Request,
  res: Response
): Promise<void> => {
  const files = Array.isArray(req.files) ? req.files : [];

  const product = await createProduct(
    req.body as Record<string, unknown>,
    files
  );

  res.status(201).json({
    success: true,
    message: "Product created successfully",
    data: product,
  });
};