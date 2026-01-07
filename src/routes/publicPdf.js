import path from "path";
import fs from "fs";

const pdfCarpeta = process.env.PDF_CARPETA;

export function servePdf(req, res) {
  const { file } = req.params;
  console.log('PPPPPPPPPPPPPPPPPPP', file);

  const pdfPath = path.resolve(
    `${pdfCarpeta}/`,
    `${file}`
  );

  console.log('PPPPPPPPPPPPPPPPPPP', pdfPath);

  if (!fs.existsSync(pdfPath)) {
    return res.status(404).send("PDF no encontrado");
  }

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "inline");

  res.sendFile(pdfPath);
}
