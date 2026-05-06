import path from "path";
import { getMapCliente } from "../global/mapClientes.js";
import { sendMsg } from "./sendMsg.js";

async function TW_sendMessageTemplate(req, res) {
  let {
    id_cliente,
    number,
    t_mensaje,
    variable_01,
    variable_02,
    variable_03,
    variable_04,
    variable_05,
    variable_06,
    variable_07,
    id_sender,
    partida,
    periodo,
    tasa,
    id_plantilla,
  } = req.body;

  if (!id_cliente) {
    id_cliente = 1038;
  }
  if (!t_mensaje) {
    t_mensaje = "POR_MENSAJE";
  }
  
  
  if (id_cliente == 1038) {
    // variable_01 = periodo;
    // variable_02 = partida;
    // variable_03 = tasa;
    variable_04 = req.file?.originalname;
  }

  const fileName = req.file?.path;

  const datosCliente = await getMapCliente(id_cliente);
  if (!datosCliente) {
    return res.status(500).json({
      proceso: false,
      error: `No se encontraron datos del cliente: ${id_cliente}`,
    });
  }


  // si datosClientes no tiene valor retornno res.status(500).json({ ok: false, error: error.message });
  if (!id_cliente) {
    return res.status(500).json({
      proceso: false,
      error: `No se encontró el cliente: ${id_cliente}`,
    });
  }
  if (t_mensaje === "SOLO_ARCHIVO") {
    return res.status(500).json({
      proceso: true,
      mensaje: `Archivo subido correctamente, pero no se envió mensaje porque t_mensaje es SOLO_ARCHIVO.`,
    });
  } else /* if (t_mensaje === "POR_MENSAJE" || t_mensaje === "PLANTILLA") */ {
    if (id_cliente == 3000 || id_cliente == 3034) {
      // cambio el contenido de la variable variable_01 a minuscula
      variable_01 = variable_01.toLowerCase();
    }
    const contentVariables = {};
    if (variable_01) contentVariables["1"] = variable_01;
    if (variable_02) contentVariables["2"] = variable_02;
    if (variable_03) contentVariables["3"] = variable_03;
    if (variable_04) contentVariables["4"] = variable_04;
    if (variable_05) contentVariables["5"] = variable_05;
    if (variable_06) contentVariables["6"] = variable_06;
    if (variable_07) contentVariables["7"] = variable_07;

    const mensajeEnviado = await sendMsg(
      id_cliente,
      contentVariables,
      number,
      id_sender,
      id_plantilla,
      t_mensaje,
    );

    res.status(200).json(mensajeEnviado);
  }
}

export { TW_sendMessageTemplate };
