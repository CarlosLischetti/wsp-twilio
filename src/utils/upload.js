import "dotenv/config";
import multer from "multer";
import path from "path";
import fs from "fs";

const { existsSync, mkdirSync } = fs;

/**
 * Carpeta base donde se guardarán los PDFs
 * Se toma desde variable de entorno
 */
const BASE_DIR = process.env.PDF_CARPETA;

if (!BASE_DIR) {
  throw new Error("❌ La variable de entorno PDF_CARPETA no está definida");
}

/**
 * Configuración del storage en disco
 */
const storage = multer.diskStorage({
  /**
   * Define la carpeta destino del archivo
   */
  destination: (req, file, cb) => {
    try {
      const uploadPath = path.resolve(BASE_DIR);

      // Crear la carpeta si no existe
      if (!existsSync(uploadPath)) {
        mkdirSync(uploadPath, { recursive: true });
      }

      cb(null, uploadPath);
    } catch (error) {
      cb(error);
    }
  },

  /**
   * Define el nombre final del archivo guardado
   */
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, ext);
    
    /* 
    // Nombre único para evitar sobrescrituras
    const uniqueName =
      baseName.replace(/\s+/g, "_") +
      "_" +
      Date.now() +
      "_" +
      Math.round(Math.random() * 1e6) +
      ext; */

    cb(null, file.originalname);
  },
});

/**
 * Filtro de archivos
 * Solo permite PDFs
 */
const fileFilter = (req, file, cb) => {
  const allowedTypes = ["application/pdf", "application/json", "text/json","image/png", "image/jpeg"];

  
  if (!allowedTypes.includes(file.mimetype)) {
    // Error controlado (NO MulterError)
    return cb(new Error("❌ Solo se permiten archivos PDF"), false);
  }

  cb(null, true);
};

/**
 * Instancia de Multer
 */
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
});

/**
 * Middleware listo para usar en rutas
 * Espera UN archivo con el nombre de campo "archivo"
 */
console.log("Middleware__subida_de_archivos_configurado_correctamente", upload);
const uploadPDF = upload.single("file");

export { uploadPDF };
