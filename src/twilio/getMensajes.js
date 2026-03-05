import { getWhatsAppMessages } from "../servicios/getWhatsAppMessages.js";

async function getMensajes(req, res) {
  let { id_cliente, from, to, fecha_inicial, fecha_final, pageSize, cursor } =
    req.body;
  let accountSid = "";
  let authToken = "";
  if (id_cliente == 4008) {
    accountSid = "AC27f268eba2a43ba7482f04a637885fba";
    authToken = "ddb8cc4e6905989d96929c53fc260713";
  } else if (id_cliente == 1038) {
    accountSid = "ACc0167f77b12b73455f4b91c29547ca8e";
    authToken = "9afca29e09b4ccd8e488791062365ff6";
  } else if (id_cliente == 3072) {
    accountSid = "ACc0167f77b12b73455f4b91c29547ca8e";
    authToken = "9afca29e09b4ccd8e488791062365ff6";
  } else if (id_cliente == 3000) {
    accountSid = "ACc0167f77b12b73455f4b91c29547ca8e";
    authToken = "9afca29e09b4ccd8e488791062365ff6";
  }

  if (!fecha_inicial) {
    fecha_inicial = "2026-01-01";
  }
  if (!fecha_final) {
    fecha_final = new Date().toISOString().split("T")[0];
  }

  /* 
  const data = await getWhatsAppMessages({
    accountSid: accountSid,
    authToken: authToken,
    from: `whatsapp:+${from}`,
    to: `whatsapp:+${to}`,
    startDate: new Date(fecha_inicial),
    endDate: new Date(fecha_final),
  }); */
  const data = await getWhatsAppMessages({
    accountSid: accountSid,
    authToken: authToken,
    from: from,
    to: to,
    startDate: new Date(fecha_inicial),
    endDate: new Date(fecha_final),
    pageSize,
    cursor,
  });

  // console.log(JSON.stringify(data, null, 2));

  res.json({
    data,
  });
}
export { getMensajes };
