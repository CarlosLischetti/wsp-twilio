const accountSid = process.env.ACCOUNT_SID;
const authToken = process.env.AUTH_TOKEN;
const client = require("twilio")(accountSid, authToken);
const { getWhatsappMessageInfo } = require("./getWhatsappMessageInfo");

async function TW_sendMessage(req, res) {
  const { mesage, number } = req.body;

  let resultState = "ERROR";
  let resultMsg = "";

  // await client.messages
  //   .create({
  //               from: 'whatsapp:+14155238886',
  //       contentSid: 'HXb5b62575e6e4ff6129ad7c8efe1f983e',
  //       contentVariables: '{"1":"12/1","2":"3pm"}',
  //       to: 'whatsapp:+5493415027238'
  //   })
  //   .then(message => console.log(message.sid))

  // await client.messages
  //   .create({
  //     body: message,
  //     from: "whatsapp:+14155238886",
  //     to: "whatsapp:+" + number,
  //   })
  //   .then((message) => {
  //     resultState = "OK";
  //     resultMsg = message.sid;
  //   });

  client.messages
    .create({
      //from: "whatsapp:+14155238886",
      from: "whatsapp:+5493329604447",
      contentSid: "HX396c1a33196f2d776f660ba7389ddae8",
      contentVariables:
        '{"1":"Clínica San Andrés","2":"Carlos Lischetti", "3":"Sergio Cureta", "4":"7 de enero", "5":"16:00", "6":"Traumatología"}',
      to: "whatsapp:+5493415027238",
    })
    .then((message) => {
      console.log(message);
      const resultadoEnvio = getWhatsappMessageInfo(message.sid);
      console.log(resultadoEnvio);
      resultState = "OK";
      resultMsg = message.sid;
    });

  res.status(200).json({ resultState, resultMsg });
}

module.exports = {
  TW_sendMessage,
};
