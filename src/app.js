import express from "express";
import bodyParser from "body-parser";
import { uploadPDF } from "./utils/upload.js";

import http from "http";
import "dotenv/config";
import { TW_sendMessageTemplate } from "./twilio/sendMessageTemplate.js";
import { TW_sendMessageJSON } from "./twilio/sendMessageJSON.js";
import { servePdf } from "./routes/publicPdf.js";
import { exportTwilioWhatsAppMessages } from "./twilio/twilioExport.js";
import { getMensajes } from "./twilio/getMensajes.js";
import { getWhatsappMessageInfo } from "./twilio/getWhatsappMessageInfo.js";
import fs from "fs";

const CARPETA_ARCHIVOS = process.env.CARPETA_ARCHIVOS;
// Crear carpeta de archivos si no existe
/* 
if (!fs.existsSync(CARPETA_ARCHIVOS)) {
  fs.mkdirSync(CARPETA_ARCHIVOS, { recursive: true });
  console.log(`Carpeta creada: ${CARPETA_ARCHIVOS}`);
}
if (!fs.existsSync(`${CARPETA_ARCHIVOS}/Planillas`)) {
  fs.mkdirSync(`${CARPETA_ARCHIVOS}/Planillas`, { recursive: true });
  console.log(`Carpeta creada: ${CARPETA_ARCHIVOS}/Planillas`);
} */

const app = express();

// Configurar body-parser PARA JSON
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const port = process.env.PORT || 3000;

app.use(express.json());

app.get("/", (_, res) => {
  res.send("🟢 API WhatsApp Twilio OK");
});

app.get("/boleta/:file", servePdf);

app.post("/sendMsgTemplateFull", uploadPDF, (req, res) => {
  TW_sendMessageTemplate(req, res);
});

app.post("/sendMsgTemplate", uploadPDF, (req, res) => {
  TW_sendMessageTemplate(req, res);
});

app.post("/sendMsgJSON", uploadPDF, (req, res) => {
  TW_sendMessageJSON(req, res);/* 
  res.json({
    ok: true,
    archivo: req.file,
  }); */
});

app.post("/getMensajes", (req, res) => {
  getMensajes(req, res);
});

app.post("/getMensajesTwilio", async (req, res) => {
  const {
    id_cliente,
    fecha_inicial,
    fecha_final,
    from,
    to,
    indice,
    outputFile = "twilio_whatsapp_messages.xlsx",
  } = req.body;
  const respuestaTwilio = await exportTwilioWhatsAppMessages(
    id_cliente,
    fecha_inicial,
    fecha_final,
    from,
    to,
    indice,
    outputFile,
  );
  res.json(respuestaTwilio);
});

app.post("/getMensajeEstado", async (req, res) => {
  const { id_cliente, messageSid } = req.body;
  const mensajeEstado = await getWhatsappMessageInfo(id_cliente, messageSid);
  res.json(mensajeEstado);
});

//app.get("/messages/:sid", TW_getMessageStatus);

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
