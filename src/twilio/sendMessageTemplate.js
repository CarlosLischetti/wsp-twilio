import path from "path";
import { getMapCliente } from "../global/mapClientes.js";
import { sendMsg } from "./sendMsg.js";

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

  const fileName = req.file?.path;

  const datosCliente = await getMapCliente(id_cliente);

  // si datosClientes no tiene valor retornno res.status(500).json({ ok: false, error: error.message });
  if (!id_cliente) {
    return res.status(500).json({
      ok: false,
      error: `No se encontró el cliente: ${id_cliente}`,
    });
  }

  // crear un objeto que contenga las variables variable_01, variable_02variable_03 y variable_04 que tengan valor asignado
  const contentVariables = {};
  if (variable_01) contentVariables["1"] = variable_01;
  if (variable_02) contentVariables["2"] = variable_02;
  if (variable_03) contentVariables["3"] = variable_03;
  if (variable_04) contentVariables["4"] = variable_04;
  if (variable_05) contentVariables["5"] = variable_05;
  if (variable_06) contentVariables["6"] = variable_06;

  const mensajeEnviado = await sendMsg(id_cliente, contentVariables, number, id_sender, fileName);
  res.status(200).json(mensajeEnviado);
}

/* 
  twilioClient.messages
    .create({
      from: `whatsapp:+${datosCliente.cl_twl_number}`,
      contentSid: datosCliente.cl_twl_template_id,
      contentVariables: JSON.stringify(contentVariables),
      to: `whatsapp:+${number}`,
    })
    .then(async (message) => {
      const resultadoGrabarMensaje = await grabarMensaje({
        id_mensaje: message.sid,
        id_cliente: parseInt(id_cliente),
        from: message.from?.replace("whatsapp:+", ""),
        to: message.to?.replace("whatsapp:+", ""),
        mensaje: message.body,
        id_sender: id_sender,
      });
      const info = await getWhatsappMessageInfo(id_cliente, message.sid);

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
        const logEntry = `${new Date().toISOString()}, From: ${message.from}, To: ${number}, Template: HX7658aaf942c612fe5dfa58d7d9db0f8a, Variables: ${JSON.stringify(
          { 1: variable_01, 2: variable_02, 3: variable_03, 4: variable_04 },
        )}, MessageSid: ${message.sid}, Resultado; ${info?.estado || null} \n`;
        fs.appendFile(`${folder}/${year}${month}.log`, logEntry, (err) => {
          if (err) {
            console.error("Error al guardar el registro del mensaje:", err);
          }
        });
      } catch (error) {
        console.error("Error al procesar el log:", error.message);
      }
      res.status(200).json({
        ok: true,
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
      res.status(500).json({ ok: false, error: error.message });
    }); */

export { TW_sendMessageTemplate };
