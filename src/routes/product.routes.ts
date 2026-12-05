import { Router } from "express";

import {
  createProductController,
  getProductsController,
} from "../controllers/product.controller.js";

import { uploadImages } from "../middlewares/upload.middleware.js";

const router = Router();

router.get("/", getProductsController);

router.post("/", uploadImages, createProductController);

export default router;