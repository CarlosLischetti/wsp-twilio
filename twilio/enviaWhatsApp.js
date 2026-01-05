// Download the helper library from https://www.twilio.com/docs/node/install
const twilio = require("twilio"); // Or, for ESM: import twilio from "twilio";

// Find your Account SID and Auth Token at twilio.com/console
// and set the environment variables. See http://twil.io/secure
const accountSid = process.env.ACCOUNT_SID;
const authToken = process.env.AUTH_TOKEN;
const client = twilio(accountSid, authToken);

async function createMessage() {
  const message = await client.messages.create({
    body: "This is a WhatsApp message sent with Twilio!",
    from: "whatsapp:+5493329604447",
    to: "whatsapp:+5493415027238",
  });

  console.log(message.body);
}

module.exports = {
  createMessage,
};
