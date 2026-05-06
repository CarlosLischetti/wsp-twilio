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
    return res.status(400).json({
      estado: false,
      error: "archivo requerido o id_proceso requerido",
    });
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
  console.log(`000001_Cantidad_de_mensajes_a_enviar: ${respuestaVariables.respuesta.registros.length}`);
  if (respuestaVariables.respuesta.registros.length > 0) {
    const registros = respuestaVariables.respuesta.registros;
    for (const registro of registros) {
      console.log(`000002_Enviando_mensaje_numero: ${cuentaMensajes + 1}`, registro);
      let {
        tv_variable_01,
        tv_variable_02,
        tv_variable_03,
        tv_variable_04,
        tv_variable_05,
        tv_variable_06,
        tv_variable_07,
        tv_variable_08,
        tv_variable_09,
        tv_variable_10,
        tv_numero,
        tv_id_sender,
        tv_id_plantilla
      } = registro;

      if (id_cliente == 4008) {
        tv_variable_02 = tv_variable_02.trim().replace(/\s+/g, " ");
      }

      const contentVariables = {};

      if (tv_variable_01) contentVariables["1"] = tv_variable_01;
      if (tv_variable_02) contentVariables["2"] = tv_variable_02;
      if (tv_variable_03) contentVariables["3"] = tv_variable_03;
      if (tv_variable_04) contentVariables["4"] = tv_variable_04;
      if (tv_variable_05) contentVariables["5"] = tv_variable_05;
      if (tv_variable_06) contentVariables["6"] = tv_variable_06;
      if (tv_variable_07) contentVariables["7"] = tv_variable_07;      if (tv_variable_08) contentVariables["8"] = tv_variable_08;
      if (tv_variable_08) contentVariables["8"] = tv_variable_08;
      if (tv_variable_09) contentVariables["9"] = tv_variable_09;
      if (tv_variable_10) contentVariables["10"] = tv_variable_10;
      
      console.log(`000003_Contenido_de_variables_para_mensaje_numero_${cuentaMensajes + 1}:`, contentVariables, tv_id_plantilla);
      cuentaMensajes++;
      const mensajeEnviado = await sendMsg(
        id_cliente,
        contentVariables,
        tv_numero,
        tv_id_sender,
        tv_id_plantilla,
        "PLANTILLA",
      );
      console.log(`000004_Respuesta_al_enviar_mensaje_numero_${cuentaMensajes}:`, mensajeEnviado);
      // hago una espera de 300 milisegundos antes de continuar con el bucle for que envía los mensajes
      await new Promise((resolve) => setTimeout(resolve, 900));
    }
  }
      return res.status(200).json({
      estado: true,
      error: null,
    });
}

export { TW_sendMessageJSON };
