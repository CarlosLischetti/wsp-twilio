import { getWhatsAppMessages } from "../servicios/getWhatsAppMessages.js";

async function getMensajes(req, res) {
  const data = await getWhatsAppMessages({
    accountSid: "AC27f268eba2a43ba7482f04a637885fba",
    authToken: "ddb8cc4e6905989d96929c53fc260713",
    from: "whatsapp:+5491156067441",
    to: "whatsapp:+5491124663344",
    startDate: new Date("2026-02-01"),
    endDate: new Date("2026-02-12"),
  });
  // console.log(JSON.stringify(data, null, 2));
  
  res.json({
    data
  });
}
export { getMensajes };