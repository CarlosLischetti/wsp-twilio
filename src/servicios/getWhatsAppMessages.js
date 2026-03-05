// src/services/twilioWhatsAppMessages.js

import twilio from "twilio";

/**
 * Obtiene mensajes de WhatsApp desde Twilio con paginación cursor-based.
 *
 * @param {Object} params
 * @param {string} params.accountSid
 * @param {string} params.authToken
 * @param {string} [params.from] - Ej: "whatsapp:+5215512345678"
 * @param {string} [params.to] - Ej: "whatsapp:+14155238886"
 * @param {Date}   [params.startDate]
 * @param {Date}   [params.endDate]
 * @param {number} [params.pageSize=50]
 * @param {string} [params.cursor] - PageToken de Twilio
 *
 * @returns {Promise<{
 *   count: number,
 *   messages: Array<Object>,
 *   hasMore: boolean,
 *   nextCursor: string | null
 * }>}
 */
export async function getWhatsAppMessages({
  accountSid,
  authToken,
  from,
  to,
  startDate,
  endDate,
  pageSize = 50,
  cursor = null,
}) {
  const client = twilio(accountSid, authToken);

  const filters = {
    pageSize,
  };

  if (from) {
    filters.from = `whatsapp:+${from}`;
  }
  if (to) {
    filters.to = `whatsapp:+${to}`;
  }

  // filters.from = `whatsapp:+5493584839142`;

  if (startDate) filters.dateSentAfter = startDate;
  if (endDate) filters.dateSentBefore = endDate;
  if (cursor) filters.pageToken = cursor;

  const page = await client.messages.page(filters);

  const messages = page.instances
    .filter(
      (m) => m.from?.startsWith("whatsapp:") || m.to?.startsWith("whatsapp:"),
    )
    .map((m) => ({
      id: m.sid,
      direction: m.direction,
      from: m.from,
      to: m.to,
      body: m.body,
      status: m.status,
      mediaCount: Number(m.numMedia),
      errorCode: m.errorCode,
      errorMessage: m.errorMessage,
      sentAt: m.dateSent,
      createdAt: m.dateCreated,
      price_mt: m.price || 0.0, // convertir esta linea para que muestre m.price como un importe con formato 0.000 sin comillas ni signo negativo
      price: m.price ? Math.abs(parseFloat(m.price)) : 0.0,
      price_tw: 0.005,
      priceUnit: m.priceUnit,
    }));

  return {
    count: messages.length,
    messages,
    hasMore: Boolean(page.nextPageUrl),
    nextCursor: page.nextPageUrl ? page.nextPageToken : null,
  };
}
