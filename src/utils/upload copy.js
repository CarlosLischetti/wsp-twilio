import "dotenv/config";
import multer from "multer";
import path from "path";
import fs from "fs";

const { existsSync, mkdirSync } = fs;

const BASE_DIR = process.env.PDF_CARPETA;

if (!BASE_DIR) {
  throw new Error("❌ La variable de entorno PDF_CARPETA no está definida");
}

const storage = multer.diskStorage({
  destination: (req, fileName, cb) => {
    try {
      const uploadPath = path.resolve(BASE_DIR);

      if (!existsSync(uploadPath)) {
        mkdirSync(uploadPath, { recursive: true });
      }

      cb(null, uploadPath);
    } catch (error) {
      cb(error);
    }
  },

  filename: (req, fileName, cb) => {
    const ext = path.extname(fileName.originalname);
    const baseName = path.basename(fileName.originalname, ext);

    const uniqueName =
      baseName.replace(/\s+/g, "_") +
      "_" +
      Date.now() +
      "_" +
      Math.round(Math.random() * 1e6) +
      ext;

    cb(null, uniqueName);
  },
});

const fileFilter = (req, fileName, cb) => {
  const allowedTypes = ["application/pdf"];

  if (!allowedTypes.includes(fileName.mimetype)) {
    return cb(new Error("❌ Solo se permiten archivos PDF"), false);
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
});

export { upload };
