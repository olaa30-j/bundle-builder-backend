import mongoose from "mongoose";

let connectionPromise: Promise<typeof mongoose> | null = null;

const connectDB = async (): Promise<void> => {
  const mongoURI = process.env.MONGODB_URI;

  // avoid reconnection if already connected
  if (!mongoURI) {
    throw new Error("MONGODB_URI is not defined");
  }

  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(mongoURI).catch((error) => {
      connectionPromise = null;
      throw error;
    });
  }

  await connectionPromise;
};

export default connectDB;