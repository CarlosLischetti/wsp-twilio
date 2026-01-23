import { getMapCliente } from "../global/mapClientes.js";
import { getWhatsappMessageInfo } from "./getWhatsappMessageInfo.js";
import fs from "fs";
import { getTwilioClient } from "./client.js";
import { grabarMensaje } from "../global/grabarMensaje.js";

async function TW_sendMessageTemplate(req, res) {
  const {
    id_cliente,
    number,
    variable_01,
    variable_02,
    variable_03,
    variable_04,
    variable_05,
    variable_06,
    id_sender,
  } = req.body;

  const fileName = req.file?.filename;

  const datosCliente = await getMapCliente(id_cliente);

  // si datosClientes no tiene valor retornno res.status(500).json({ ok: false, error: error.message });
  if (!datosCliente) {
    return res.status(500).json({
      ok: false,
      error: `No se encontraron datos del cliente: ${id_cliente}`,
    });
  }

  // aca debo traer el map del cliente de twilio
  const twilioClient = getTwilioClient(
    datosCliente.cl_id,
    datosCliente.cl_twl_account_sid,
    datosCliente.cl_twl_auth_token,
  );

  // crear un objeto que contenga las variables variable_01, variable_02variable_03 y variable_04 que tengan valor asignado
  const contentVariables = {};
  if (variable_01) contentVariables["1"] = variable_01;
  if (variable_02) contentVariables["2"] = variable_02;
  if (variable_03) contentVariables["3"] = variable_03;
  if (variable_04) contentVariables["4"] = variable_04;
  if (variable_05) contentVariables["5"] = variable_05;
  if (variable_06) contentVariables["6"] = variable_06;
  // si
  // enviar el mensaje
  twilioClient.messages
    .create({
      from: `whatsapp:+${datosCliente.cl_twl_number}`,
      contentSid: datosCliente.cl_twl_template_id,
      contentVariables: JSON.stringify(contentVariables),
      to: `whatsapp:+${number}`,
    })
    .then(async (message) => {
      /* 
      console.log("Message SID:", message.sid);
      console.log("Message Status:", message.status);
      console.log("Message Error Code:", message.errorCode);
      console.log("Message Error Message:", message.errorMessage);
      console.log("Message Date Created:", message.dateCreated);
      console.log("Message Date Sent:", message.dateSent);
      console.log("Message Date Updated:", message.dateUpdated);
      console.log("Message To:", message.to);
      console.log("Message From:", message.from);
      console.log("Message Body:", message.body);
      console.log("Message Media:", message.media);
      console.log("Message Type:", message.type); */

      const resultadoGrabarMensaje = await grabarMensaje({
        id_mensaje: message.sid,
        id_cliente: parseInt(id_cliente),
        from: message.from?.replace("whatsapp:+", ""),
        to: message.to?.replace("whatsapp:+", ""),
        mensaje: message.body,
        id_sender: id_sender,

        // template_utilizado: datosCliente.cl_twl_template_id,
        // variables_utilizadas: contentVariables,
        // // estado: message.status,
        // error_code: message.errorCode,
        // error_message: message.errorMessage,
        // fecha_creacion: message.dateCreated,
        // fecha_envio: message.dateSent,
        // fecha_actualizacion: message.dateUpdated,
      });
      //console.log("Resultado Grabar Mensaje:", resultadoGrabarMensaje);

      const info = await getWhatsappMessageInfo(id_cliente, message.sid);
      res.status(200).json({
        ok: true,
        estado: info.estado,
        estadoTwilio: info.estadoTwilio,
        errorCode: info.error?.codigo || null,
        errorMessage: info.error?.mensaje || null,
        errorMessage: info.sid,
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

export { TW_sendMessageTemplate };
