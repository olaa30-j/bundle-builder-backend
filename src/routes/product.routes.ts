import { Router } from "express";
import { createProductController } from "../controllers/product.controller.js";
import { uploadImages } from "../middlewares/upload.middleware.js";

const router = Router();

router.post("/", uploadImages, createProductController);

export default router;