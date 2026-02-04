import { getMapCliente } from "../global/mapClientes.js";
import { subirArchivoJson } from "../utils/subirArchivoJson.js";
import { getLinkServidorDB } from "../utils/getLinkServidorDB.js";
import { getVariablesMensajesPendientes } from "../utils/getVariablesMensajesPendientes.js";
import { sendMsg } from "./sendMsg.js";

async function TW_sendMessageJSON(req, res) {
  const { id_cliente, id_proceso } = req.body;

  const archivo = req.file?.path;

  // agrego las validaciones para controlar que id_cliente y fileName tengan un valor, caso contrario return mensaje de error
  if (!id_cliente) {
    return res
      .status(400)
      .json({ estado: false, error: "id_cliente requerido" });
  }
  if (!id_proceso && !archivo) {
    return res.status(400).json({ estado: false, error: "archivo requerido o id_proceso requerido" });
  }

  const datosCliente = await getMapCliente(id_cliente);
  if (!datosCliente) {
    return res.status(500).json({
      estado: false,
      error: `No se encontraron datos del cliente: ${id_cliente}`,
    });
  }

  let idProceso = "";
  if (archivo) {
    const respuesta = await subirArchivoJson(
      getLinkServidorDB("guardarVariablesJSON"),
      {
        id_cliente,
      },
      archivo,
    );
    if (respuesta.estado == true) {
      idProceso = respuesta.respuesta.idProceso;
    }
  } else {
    idProceso = id_proceso;
  }

  const respuestaVariables = await getVariablesMensajesPendientes(
    id_cliente,
    idProceso,
  );
  let cuentaMensajes = 0;
  if (respuestaVariables.respuesta.registros.length > 0) {
    const registros = respuestaVariables.respuesta.registros;
    for (const registro of registros) {
      // para cada registro extraigo sus datos y envío un mensaje de whatsapp por twilio
      const {
        tv_variable_01,
        tv_variable_02,
        tv_variable_03,
        tv_variable_04,
        tv_variable_05,
        tv_variable_06,
        tv_variable_07,
      } = registro;

      let numero = null;
      let id_sender = null;

      const contentVariables = {};
      if (id_cliente == 3000 || id_cliente == 4008) {
        numero = tv_variable_02;
        id_sender = tv_variable_07;
        if (tv_variable_01) contentVariables["1"] = tv_variable_01;
        if (tv_variable_03) contentVariables["2"] = tv_variable_03;
        // if (tv_variable_04) contentVariables["4"] = tv_variable_04;
        // if (tv_variable_05) contentVariables["5"] = tv_variable_05;
        // if (tv_variable_06) contentVariables["6"] = tv_variable_06;
        // if (tv_variable_07) contentVariables["6"] = tv_variable_07;
      } else {
        numero = registro.tv_numero;
        if (tv_variable_01) contentVariables["1"] = tv_variable_01;
        if (tv_variable_02) contentVariables["2"] = tv_variable_02;
        if (tv_variable_03) contentVariables["3"] = tv_variable_03;
        if (tv_variable_04) contentVariables["4"] = tv_variable_04;
        if (tv_variable_05) contentVariables["5"] = tv_variable_05;
        if (tv_variable_06) contentVariables["6"] = tv_variable_06;
        if (tv_variable_07) contentVariables["7"] = tv_variable_07;
      }

      cuentaMensajes++;
      const mensajeEnviado = await sendMsg(
        id_cliente,
        contentVariables,
        numero,
        id_sender,
        null,
        'PLANTILLA',
      );

      // hago una espera de 300 milisegundos antes de continuar con el bucle for que envía los mensajes
      await new Promise((resolve) => setTimeout(resolve, 900));

      console.log("MMMMMMMMMMMMMMMMMMMMMMMMMMMMMensajeEnviado", mensajeEnviado, new Date());
    }
  }
  console.log("CCCCCCCCCCCCCCCCCCCCCCCcuentaMensajes", cuentaMensajes);
}

export { TW_sendMessageJSON };
