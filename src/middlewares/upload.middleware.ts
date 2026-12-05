import multer from "multer";
import AppError from "../utils/app-error.js";

const storage = multer.memoryStorage();

const fileFilter: multer.Options["fileFilter"] = (
  _req,
  file,
  callback
) => {
  if (!file.mimetype.startsWith("image/")) {
    callback(
      new AppError("Only image files are allowed", 400)
    );
    return;
  }

  callback(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 10,
  },
});

export const uploadImages = upload.any();