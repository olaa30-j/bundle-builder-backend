import type { Request, Response } from "express";
import app from "../src/app.js";
import connectDB from "../src/config/database.js";

export default async function handler(req: Request, res: Response) {
  try {
    await connectDB();  
  } catch (err) {
    console.error("Database connection failed:", err);
    return res
      .status(500)
      .json({ success: false, message: "Database connection failed" });
  }

  return app(req, res);
}