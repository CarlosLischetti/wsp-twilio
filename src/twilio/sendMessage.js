import { getMapCliente } from "../global/mapClientes.js";
import { getTwilioClient } from "./client.js";
import { getWhatsappMessageInfo } from "./getWhatsappMessageInfo.js";

export async function TW_sendMessage(req, res) {
  try {
    const { id_cliente, message, number } = req.body;
    
    /* 
    const fileName = req.file?.path;
    console.log("FFFFFFFFFFFFFFFFFile", fileName);   */

    if (!message || !number) {
      return res.status(400).json({
        error: "message y number son obligatorios",
      });
    }
    const datosCliente = await getMapCliente(id_cliente);

    // si datosClientes no tiene valor retornno res.status(500).json({ ok: false, error: error.message });
    if (!datosCliente) {
      return res.status(500).json({
        ok: false,
        error: `No se encontraron datos del cliente: ${id_cliente}`,
      });
    }

    const twilioClient = getTwilioClient(
      datosCliente.cl_id,
      datosCliente.cl_twl_account_sid,
      datosCliente.cl_twl_auth_token,
    );

    twilioClient.messages
      .create({
        from: "whatsapp:+14155238886",
        to: `whatsapp:${number}`,
        body: message,
      })
      .then(async (message) => {
        console.log(message.sid);
        const info = await getWhatsappMessageInfo(id_cliente, message.sid);
        res.status(200).json({
          ok: true,
          messageSid: message.sid,
          info,
        });
      })
      .catch((error) => {
        console.error(error);
        res.status(500).json({
          ok: false,
          error: error.message,
        });
      });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      ok: false,
      error: error.message,
    });
  }
}
