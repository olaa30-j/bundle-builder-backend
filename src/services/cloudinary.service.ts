import { Readable } from "node:stream";
import type { UploadApiResponse } from "cloudinary";
import cloudinary from "../config/cloudinary.js";

export type UploadedImage = {
  imageUrl: string;
  publicId: string;
};

export const uploadImage = (
  file: Express.Multer.File
): Promise<UploadedImage> => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "bundle-builder/products",
        resource_type: "image",
      },
      (error, result?: UploadApiResponse) => {
        if (error || !result) {
          reject(error ?? new Error("Image upload failed"));
          return;
        }

        resolve({
          imageUrl: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    Readable.from(file.buffer).pipe(stream);
  });
};

export const deleteImage = async (
  publicId: string
): Promise<void> => {
  await cloudinary.uploader.destroy(publicId);
};