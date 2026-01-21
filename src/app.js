import express from "express";
import bodyParser from "body-parser";

import multer from "multer";
import { existsSync } from "fs";

import http from "http";
import "dotenv/config";
/* 
import { TW_sendMessage } from "./twilio/sendMessage.js";
import { TW_sendMessageTemplate } from "./twilio/sendMessageTemplate.js"; */
import { TW_sendMessageTemplateFull } from "./twilio/sendMessageTemplateFull.js";
import { TW_sendMessage } from "./twilio/sendMessage.js";
// import { TW_statusWebhook } from "./twilio/statusWebhook.js";
import { servePdf } from "./routes/publicPdf.js";
import { crearCarpeta } from "../../funciones/fncFiles.js";

const app = express();

// Configurar body-parser PARA JSON
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const port = process.env.PORT || 3000;

app.use(express.json());

const storage = multer.diskStorage({
  destination: async function (req, file, cb) {
    let pathArchivo = process.env.PDF_CARPETA;
    if (pathArchivo.endsWith("/")) {
      pathArchivo = pathArchivo.slice(0, -1);
    }
    pathArchivo = pathArchivo + "/";
    if (!existsSync(pathArchivo)) {
      await crearCarpeta(pathArchivo);
    }
    cb(null, pathArchivo);
  },
  filename: function (req, file, cb) {
    cb(null, file.originalname);
  },
});
const upload = multer({ storage });

app.get("/", (_, res) => {
  res.send("🟢 API WhatsApp Twilio OK");
});

app.get("/boleta/:file", servePdf);

app.post(
  "/sendMsg",
  upload.single("file"),
  TW_sendMessage,
);
app.post(
  "/sendMsgTemplateFull",
  upload.single("file"),
  TW_sendMessageTemplateFull,
);
//app.get("/messages/:sid", TW_getMessageStatus);
//app.post("/status", TW_statusWebhook);

/*
Configurar Twilio (CRÍTICO)
En la Consola Twilio:
WhatsApp Sender / Messaging Service
Status Callback URL:
POST https://tu-dominio.com/twilio/status

Estados que Twilio envía:
sent
delivered
read
failed
undelivered
*/

const server = http.createServer(app);
server.listen(port, () => {
  console.log(`🟢 Server listening on port ${port}`);
});
