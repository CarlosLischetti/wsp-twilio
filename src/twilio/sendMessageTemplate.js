import { twilioClient } from "./client.js";
import { getWhatsappMessageInfo } from "./getWhatsappMessageInfo.js";

export async function TW_sendMessageTemplate(req, res) {
  const { number } = req.body;

  let resultState = "ERROR";
  let resultMsg = "";

  twilioClient.messages
    .create({
      from: "whatsapp:+5493329604447",
      contentSid: "HX396c1a33196f2d776f660ba7389ddae8",
      contentVariables:
        '{"1":"Clínica San Andrés","2":"Carlos Lischetti", "3":"Sergio Cureta", "4":"7 de enero", "5":"16:00", "6":"Traumatología"}',
      to: `whatsapp:+${number}`,
    })
    .then(async (message) => {
      const info = await getWhatsappMessageInfo(message.sid);
      res.status(200).json({
        ok: true,
        messageSid: message.sid,
        info,
      });
    });
}
