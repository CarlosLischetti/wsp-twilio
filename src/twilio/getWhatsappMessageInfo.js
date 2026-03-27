import { getTwilioClient } from "./client.js";
import { getMapCliente } from "../global/mapClientes.js";

function normalizeStatus(status) {
  const map = {
    queued: "EN_COLA",
    sent: "ENVIADO",
    delivered: "ENTREGADO",
    read: "LEIDO",
    failed: "ERROR",
    undelivered: "NO_ENTREGADO",
  };
  return map[status] ?? "DESCONOCIDO";
}

async function getWhatsappMessageInfo(id_cliente, messageSid, twilioClient) {
  if (!messageSid) {
    throw new Error("messageSid requerido");
  }

  if (!twilioClient) {
    const datosCliente = await getMapCliente(id_cliente);
    if (!datosCliente) {
      return {
        estado: false,
        error: {
          codigo: "ERROR_CLIENTE",
          mensaje: "Error al obtener en las credenciales del cliente o cliente no encontrado",
        },
      };
    }
    twilioClient = getTwilioClient(
      datosCliente.cl_id,
      datosCliente.cl_twl_account_sid,
      datosCliente.cl_twl_auth_token,
    );
  }

  if (!twilioClient) {
    return {
      estado: false,
      error: {
        codigo: "ERROR_TW_CLIENTE",
        mensaje: "Error al obtener Cliente TW, verificar credenciales",
      },
    };
  }


  try {
    const message = await twilioClient.messages(messageSid).fetch();
    return {
      estado: true,
      sid: message.sid,
      to: message.to,
      telefonoDestinatario: message.to?.replace("whatsapp:", ""),
      estadoTwilio: message.status,
      estado: normalizeStatus(message.status),
      fueEntregado: ["delivered", "read"].includes(message.status),
      fueLeido: message.status === "read",
      huboError: Boolean(message.errorCode),
      error: message.errorCode
        ? {
          codigo: message.errorCode,
          mensaje: message.errorMessage,
        }
        : null,
      fechas: {
        creado: message.dateCreated,
        enviado: message.dateSent,
        actualizado: message.dateUpdated,
      },
    };
  } catch (error) {
    return {
      estado: false,
      error: {
        codigo: error.code || "ERROR_DESCONOCIDO",
        mensaje: error.message || "Error desconocido al obtener mensaje",
      },
    };
  }
}

export { getWhatsappMessageInfo };
