import { twilioClient } from "./client.js";
import { getWhatsappMessageInfo } from "./getWhatsappMessageInfo.js";
import fs from 'fs';

async function TW_sendMessageTemplate(req, res) {
  // Extraemos los datos del body (asegúrate de que el curl los envíe)
  const {
    number,
    periodo,
    partida,
    tasa,
    id_cliente,
  } = req.body;

  const fileName = req.file?.filename;

  twilioClient.messages
    .create({
      from: "whatsapp:+5492983523152",
      contentSid: "HX7658aaf942c612fe5dfa58d7d9db0f8a",
      contentVariables: JSON.stringify({
        1: periodo,
        2: partida,
        3: tasa,
        4: fileName,
      }),
      to: `whatsapp:+${number}`,
    })
    .then(async (message) => {
      const info = await getWhatsappMessageInfo(id_cliente, message.sid);
      res.status(200).json({
        ok: true,
        messageSid: message.sid,
        info,
      });

      // agregame la programación necesaria para guardar en un archivo de texto en la misma carpeta un registro de los mensajes enviados con los siguientes datos: fecha y hora, número de destino, template utilizado, variables utilizadas, messageSid
      const logEntry = `Fecha y Hora: ${new Date().toISOString()}, Número de Destino: ${number}, Template Utilizado: HX7658aaf942c612fe5dfa58d7d9db0f8a, Variables Utilizadas: ${JSON.stringify({ 1: periodo, 2: partida, 3: tasa, 4: fileName })}, MessageSid: ${message.sid}, Resultado; ${info.estado} \n`;
      fs.appendFile('message_logs.txt', logEntry, (err) => {
        if (err) {
          console.error('Error al guardar el registro del mensaje:', err);
        }
      });

    })
    .catch((error) => {
      console.error("Error Twilio:", error);
      res.status(500).json({ ok: false, error: error.message });
    });
}

export { TW_sendMessageTemplate };