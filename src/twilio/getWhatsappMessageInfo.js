import { getTwilioClient } from "./client.js";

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

export async function getWhatsappMessageInfo(id_cliente, messageSid) {
  if (!messageSid) {
    throw new Error("messageSid requerido");
  }

  const twilioClient = getTwilioClient(id_cliente);

  const message = await twilioClient.messages(messageSid).fetch();

  return {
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
}
