import { twilioClient } from "./client.js";
import { getWhatsappMessageInfo } from "./getWhatsappMessageInfo.js";
import fs from 'fs';

export async function TW_sendMessageTemplate(req, res) {
  // Extraemos los datos del body (asegúrate de que el curl los envíe)
  const {
    number,
    periodo,
    partida,
    tasa,
    clienteId,
    fileName,
  } = req.body;

  // Armamos la URL para la variable {{4}}
  const urlArchivo = `${clienteId || "1038"}/${fileName || "trff.pdf"}`;

  //const urlArchivo = `https://demo.twilio.com/owl.png`;

  twilioClient.messages
    .create({
      from: "whatsapp:+5493329604447",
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
      const info = await getWhatsappMessageInfo(message.sid);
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

export async function TW_sendMessageTemplate_Respaldo(req, res) {
  const { number, template, nombreContribuyente, periodo, tasa } = req.body;

  // twilioClient.messages
  //   .create({
  //     from: "whatsapp:+5493329604447",
  //     contentSid: "HXa4743bffaa3af6540b54f196c49f49ad",
  //     contentVariables: JSON.stringify({
  //       1: nombreContribuyente,
  //       2: periodo,
  //       3: tasa,
  //       4: "https://www.dlksistemas.ar/Sistemas/1038/3000.jpg",
  //     }),
  //     to: `whatsapp:+${number}`,
  //   })
  //   .then(async (message) => {
  //     const info = await getWhatsappMessageInfo(message.sid);
  //     res.status(200).json({
  //       ok: true,
  //       messageSid: message.sid,
  //       info,
  //     });
  //   });

  twilioClient.messages
    .create({
      from: "whatsapp:+5493329604447",
      contentSid: "HXbfd9edfcc02f3502eee3bb6520b86b0c",
      contentVariables: JSON.stringify({
        1: nombreContribuyente,
        2: periodo,
        3: tasa,
      }),
      to: `whatsapp:+${number}`,
    })
    .then(async (message) => {
      const info = await getWhatsappMessageInfo(message.sid);
      res.status(200).json({
        ok: true,
        messageSid: message.sid,
        info,
        message,
      });
    });

  /*
    Ejemplos de parámetros
    contentSid: "HXcc7f1716252069008c24421028df0384"
    contentVariables:    
        '{"1":"Clínica San Andrés","2":"Carlos Lischetti", "3":"Sergio Cureta", "4":"7 de enero", "5":"16:00", "6":"Traumatología"}',


*/
}
