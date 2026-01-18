import { getMapCliente } from "../global/mapClientes.js";
//import { twilioClient } from "./client.js";
import { getWhatsappMessageInfo } from "./getWhatsappMessageInfo.js";
import fs from "fs";
import { getTwilioClient } from "./client.js";

async function TW_sendMessageTemplateFull(req, res) {
  const {
    id_cliente,
    number,
    variable_01,
    variable_02,
    variable_03,
    variable_04,
    variable_05,
  } = req.body;

  const fileName = req.file?.filename;

  const datosCliente = await getMapCliente(id_cliente);

  console.log("DDDDDDDDDDDDDDDatos Cliente", datosCliente);

  /* if (!datosCliente.cl_id == 1038) {
    twilioClient.messages
      .create({
        from: "whatsapp:+5492983523152",
        contentSid: "HX7658aaf942c612fe5dfa58d7d9db0f8a",
        contentVariables: JSON.stringify({
          1: variable_01,
          2: variable_02,
          3: variable_03,
          4: variable_04,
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
        const logEntry = `Fecha y Hora: ${new Date().toISOString()}, Número de Destino: ${number}, Template Utilizado: HX7658aaf942c612fe5dfa58d7d9db0f8a, Variables Utilizadas: ${JSON.stringify(
          { 1: variable_01, 2: variable_02, 3: variable_03, 4: variable_04 },
        )}, MessageSid: ${message.sid}, Resultado; ${info.estado} \n`;
        fs.appendFile("message_logs.txt", logEntry, (err) => {
          if (err) {
            console.error("Error al guardar el registro del mensaje:", err);
          }
        });
      })
      .catch((error) => {
        console.error("Error Twilio:", error);
        res.status(500).json({ ok: false, error: error.message });
      });
  } else */ {
    // acpa debo traer el map del cliente de twilio
    const twilioClient = getTwilioClient(
      datosCliente.cl_id,
      datosCliente.cl_twl_account_sid,
      datosCliente.cl_twl_auth_token,
    );

    twilioClient.messages
      .create({
        from: `whatsapp:+${datosCliente.cl_twl_number}`,
        contentSid: datosCliente.cl_twl_template_id,
        contentVariables: JSON.stringify({
          1: variable_01,
          2: variable_02,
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
        const logEntry = `Fecha y Hora: ${new Date().toISOString()}, Número de Destino: ${number}, Template Utilizado: HX7658aaf942c612fe5dfa58d7d9db0f8a, Variables Utilizadas: ${JSON.stringify(
          { 1: variable_01, 2: variable_02, 3: variable_03, 4: variable_04 },
        )}, MessageSid: ${message.sid}, Resultado; ${info.estado} \n`;
        fs.appendFile("message_logs.txt", logEntry, (err) => {
          if (err) {
            console.error("Error al guardar el registro del mensaje:", err);
          }
        });
      })
      .catch((error) => {
        console.error("Error Twilio:", error);
        res.status(500).json({ ok: false, error: error.message });
      });
  }
}

export { TW_sendMessageTemplateFull };
