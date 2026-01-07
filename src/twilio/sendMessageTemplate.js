import { twilioClient } from "./client.js";
import { getWhatsappMessageInfo } from "./getWhatsappMessageInfo.js";

export async function TW_sendMessageTemplate(req, res) {
  // Extraemos los datos del body (asegúrate de que el curl los envíe)
  const {
    number,
    template,
    nombreContribuyente,
    periodo,
    tasa,
    clienteId,
    archivoNombre,
  } = req.body;

  // Armamos la URL para la variable {{4}}
  const urlArchivo = `${clienteId || "1038"}/${archivoNombre || "trff.pdf"}`;

  //const urlArchivo = `https://demo.twilio.com/owl.png`;

  twilioClient.messages
    .create({
      from: "whatsapp:+5493329604447",
      contentSid: "HX81c82cfbc104b0595df3b831e54ebeaf",
      contentVariables: JSON.stringify({
        1: nombreContribuyente, // Corresponde a {{1}}
        2: periodo, // Corresponde a {{2}}
        3: tasa, // Corresponde a {{3}}
        4: "trff.pdf", // Corresponde a {{4}} (Media URL en tu imagen)
        //            4: urlArchivo, // Corresponde a {{4}} (Media URL en tu imagen)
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
