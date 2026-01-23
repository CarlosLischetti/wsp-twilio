import express from "express";
import bodyParser from "body-parser";
import { upload } from "./utils/upload.js";

import multer from "multer";
import { existsSync } from "fs";

import http from "http";
import "dotenv/config";
import { TW_sendMessageTemplate } from "./twilio/sendMessageTemplate.js";
import { TW_sendMessageJSON } from "./twilio/sendMessageJSON.js";
import { servePdf } from "./routes/publicPdf.js";
import { crearCarpeta } from "../../funciones/fncFiles.js";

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

app.post(
  "/sendMsgTemplateFull",
  upload.single("file"),
  TW_sendMessageTemplate,
);

app.post(
  "/sendMsgJSON",
  upload.single("file"),
  TW_sendMessageJSON,
);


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
