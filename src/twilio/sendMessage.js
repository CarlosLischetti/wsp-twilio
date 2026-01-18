import { twilioClient } from "./client.js";
import { getWhatsappMessageInfo } from "./getWhatsappMessageInfo.js";

export async function TW_sendMessage(req, res) {
  try {
    const { id_cliente, message, number } = req.body;

    if (!message || !number) {
      return res.status(400).json({
        error: "message y number son obligatorios",
      });
    }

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
