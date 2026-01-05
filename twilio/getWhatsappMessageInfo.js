import twilio from "twilio";

/**
 * Normaliza el estado de Twilio a uno de negocio
 */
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

/**
 * Obtiene información detallada de un mensaje de WhatsApp de Twilio
 */
export async function getWhatsappMessageInfo(messageSid) {
  if (!messageSid) {
    throw new Error("messageSid es requerido");
  }

  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN } = process.env;

  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) {
    throw new Error("Credenciales de Twilio no configuradas");
  }

  const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

  const message = await client.messages(messageSid).fetch();

  return {
    sid: message.sid,
    from: message.from, // ej: whatsapp:+14155238886
    to: message.to, // ej: whatsapp:+5491112345678
    telefonoDestinatario: message.to?.replace("whatsapp:", ""),
    estadoTwilio: message.status,
    estadoNormalizado: normalizeStatus(message.status),

    fueEntregado: message.status === "delivered" || message.status === "read",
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

    metadata: {
      numSegments: message.numSegments,
      price: message.price,
      priceUnit: message.priceUnit,
      apiVersion: message.apiVersion,
    },
  };
}

module.exports = { getWhatsappMessageInfo };
