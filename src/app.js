import express from "express";
import bodyParser from "body-parser";
import { uploadPDF } from "./utils/upload.js";
import { uploadPDF_1038 } from "./utils/upload_1038.js";

import http from "http";
import "dotenv/config";
import { TW_sendMessageTemplate } from "./twilio/sendMessageTemplate.js";
import { TW_sendMessageJSON } from "./twilio/sendMessageJSON.js";
import { servePdf } from "./routes/publicPdf.js";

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

/* 
app.post(
  "/sendMsgTemplateFull",
  uploadPDF.single("file"),
  TW_sendMessageTemplate,
); */

/* 
app.post(
  "/sendMsgJSON_Respaldo",
  uploadPDF.single("file"),
  TW_sendMessageJSON,
); */

app.post("/sendMsgTemplateFull", uploadPDF, (req, res) => {
  TW_sendMessageTemplate(req, res);
  res.json({
    ok: true,
    archivo: req.file,
  });
});

app.post("/sendMsgTemplateFull_1038", uploadPDF_1038, (req, res) => {
  TW_sendMessageTemplate(req, res);
  res.json({
    ok: true,
    archivo: req.file,
  });
});

app.post("/sendMsgJSON", uploadPDF, (req, res) => {
  TW_sendMessageJSON(req, res);
  res.json({
    ok: true,
    archivo: req.file,
  });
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
