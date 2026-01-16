import path from "path";
import fs from "fs";

const pdfCarpeta = process.env.PDF_CARPETA;

function servePdf(req, res) {
  const { file } = req.params;
  
  const pdfPath = path.resolve(
    `${pdfCarpeta}/`,
    `${file}`
  );


  if (!fs.existsSync(pdfPath)) {
    return res.status(404).send("PDF no encontrado");
  }

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "inline");

  res.sendFile(pdfPath);
}

export { servePdf };  