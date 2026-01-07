import express from "express";
import bodyParser from 'body-parser';

import multer from 'multer';
const upload = multer()

import http from "http";
import "dotenv/config";
import { TW_sendMessage } from "./twilio/sendMessage.js";
import { TW_sendMessageTemplate } from "./twilio/sendMessageTemplate.js";
import { TW_statusWebhook } from "./twilio/statusWebhook.js";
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

app.post("/sendMsg", TW_sendMessage);
app.post("/sendMsgTemplate", upload.single('file'),TW_sendMessageTemplate);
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
