import { getWhatsappMessageInfo } from "./getWhatsappMessageInfo.js";

export async function TW_statusWebhook(req, res) {
  try {
    const {
      MessageSid,
      MessageStatus,
      ErrorCode,
      ErrorMessage,
      To,
      From,
      id_cliente
    } = req.body;

    if (!MessageSid) {
      return res.status(400).send("MessageSid missing");
    }

    const info = await getWhatsappMessageInfo(id_cliente, MessageSid);

    // 👉 acá normalmente persistís en DB
    console.log("📩 WhatsApp status update:", {
      sid: MessageSid,
      status: MessageStatus,
      to: To,
      from: From,
      errorCode: ErrorCode,
      errorMessage: ErrorMessage,
    });

    console.log("📊 Estado normalizado:", info.estado);

    res.status(200).send("OK");
  } catch (error) {
    console.error("Webhook error:", error);
    res.status(500).send("ERROR");
  }
}
