import "dotenv/config";

import app from "../src/app.js";
import connectDB from "../src/config/database.js";

app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

export default app;