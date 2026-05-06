import { grabarMensaje } from "../global/grabarMensaje.js";
import { getWhatsappMessageInfo } from "./getWhatsappMessageInfo.js";
import { getTwilioClient } from "./client.js";
import { getMapCliente } from "../global/mapClientes.js";
import fs from "fs";
import path from "path";

async function sendMsg(
  id_cliente,
  contentVariables,
  to,
  id_sender,
  id_plantilla,
  t_mensaje
) {
  // convertir esta funcion en una promesa
  return new Promise(async (resolve) => {
    const datosCliente = await getMapCliente(id_cliente);

    if (!datosCliente) {
      resolve({
        Proceso: false,
        error: `No se encontraron los datos del cliente: ${id_cliente}`,
      });
    }

    const from = `whatsapp:+${datosCliente.cl_twl_number}`;
    let contentSid = "";
    if (id_plantilla && id_plantilla.trim() !== "") {
      contentSid = id_plantilla;
    } else {
      contentSid = datosCliente.cl_twl_template_id;
    }

    const twilioClient = getTwilioClient(
      datosCliente.cl_id,
      datosCliente.cl_twl_account_sid,
      datosCliente.cl_twl_auth_token,
    );

    /* if (id_cliente == 1038){
      resolve({ proceso: false, error: 'Terminadoooooooooooo' });}
    else */
    console.log(`000000_Iniciando_envio_de_mensaje_para_cliente: ${id_cliente}, to: ${to}, contentSid: ${contentSid}, contentVariables: ${JSON.stringify(contentVariables)}`);
    twilioClient.messages
      .create({
        from: from,
        contentSid: contentSid,
        contentVariables: JSON.stringify(contentVariables),
        to: `whatsapp:+${to}`,
      })
      .then(async (message) => {
        const pepe = {
          id_mensaje: message.sid,
          id_cliente: parseInt(id_cliente),
          from: message.from?.replace("whatsapp:+", ""),
          to: message.to?.replace("whatsapp:+", ""),
          mensaje: message.body,
          id_sender: id_sender,
          status: message.status,
          account_id: datosCliente.cl_twl_account_sid,
        };
        const resultadoGrabarMensaje = await grabarMensaje({
          id_mensaje: message.sid,
          id_cliente: parseInt(id_cliente),
          from: message.from?.replace("whatsapp:+", ""),
          to: message.to?.replace("whatsapp:+", ""),
          mensaje: message.body,
          id_sender: id_sender,
          status: message.status,
          account_id: datosCliente.cl_twl_account_sid,
          t_mensaje: t_mensaje,
          id_mensaje_original: message.sid
        });
        const info = await getWhatsappMessageInfo(id_cliente, message.sid, twilioClient);

        // Modificar el siguiente bloque try/catch para que el archivo de log se grabe en la carpeta log ubicada en la raiz del proyecto y el nombre del log esté formado año y mes de la fecha en curso
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const folder = `./log/${datosCliente.cl_id}`;
        // si no existe la carpeta folder la creo
        if (!fs.existsSync(folder)) {
          fs.mkdirSync(folder, { recursive: true });
        }
        try {
          const folder = path.join(process.cwd(), `log/${id_cliente}`);
          const logEntry = `${new Date().toISOString()}, From: ${datosCliente.cl_twl_number}, To: ${to}, Template: ${contentSid}, MessageSid: ${message.sid}, Resultado: ${info?.estado || null}, Variables: ${JSON.stringify(contentVariables)} \n`;
          fs.appendFile(`${folder}/${year}${month}.log`, logEntry, (err) => {
            if (err) {
              console.error("Error al guardar el registro del mensaje:", err);
            }
          });
        } catch (error) {
          console.error("Error al procesar el log:", error.message);
        }
        resolve({
          proceso: true,
          mensaje: "Mensaje enviado correctamente",
          estado: info.estado,
          estadoTwilio: info.estadoTwilio,
          errorCode: info.error?.codigo || null,
          errorMessage: info.error?.mensaje || null,
          errorMessage: info.sid,
          info,
        });
      })
      .catch((error) => {
        console.error("Error Twilio:", error);
        resolve({ proceso: false, error: error.message });
      });
  });
}

export { sendMsg };
