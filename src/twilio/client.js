import twilio from "twilio";

const Twilioclients = new Map();

const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN } = process.env;

if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) {
  throw new Error("Twilio credentials missing");
}

// IMPLEMENTAR UN MAP PARA CARGAR LAS CREDENCIALES DE LOS CLIENTES

function getTwilioClient(id_cliente, cl_twl_account_sid, cl_twl_auth_token) {
  if (!cl_twl_account_sid || !cl_twl_auth_token) {
    return null;
  }
  id_cliente = parseInt(id_cliente);
  if (!Twilioclients.has(id_cliente)) {
    const twilioClient = twilio(cl_twl_account_sid, cl_twl_auth_token);
    Twilioclients.set(id_cliente, twilioClient);
    return twilioClient;
  }
  return Twilioclients.get(id_cliente);
}

export { getTwilioClient };
