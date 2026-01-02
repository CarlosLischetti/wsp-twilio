const { WebhookClient } = require("dialogflow-fulfillment");
const { Comprando } = require("./Comprando");
const { pruebaWebHook } = require("./PruebaWebHook");

function botDietetica(req, res) {
  return new Promise(async (resolve, reject) => {
    console.log("Dialogflow Request headers: " + JSON.stringify(req.headers));
    console.log("Dialogflow Request body: " + JSON.stringify(req.body));
    const agent = new WebhookClient({ request: req, response: res });
    function welcome(agent) {
      agent.add(`Welcome to my agent!`);
    }

    function fallback(agent) {
      agent.add(`I didn't understand`);
      agent.add(`I'm sorry, can you try again?`);
    }

    function Z00_PruebaWebHook(agent) {
      pruebaWebHook(agent);
    }

    function S02_Comprando_S03(agent) {
      Comprando(agent);
    }

    let intentMap = new Map();
    intentMap.set("Default Welcome Intent", welcome);
    intentMap.set("Default Fallback Intent", fallback);
    intentMap.set("Z00_PruebaWebHook", Z00_PruebaWebHook);
    intentMap.set("S02_Comprando_S03", S02_Comprando_S03);
    intentMap.set("S00_ComprarComprando_S03", S02_Comprando_S03);
    intentMap.set("S03_AgregarComprando_S03", S02_Comprando_S03);
    intentMap.set("S00_SaludarComprando_S03", S02_Comprando_S03);

    // intentMap.set('your intent name here', yourFunctionHandler);
    // intentMap.set('your intent name here', googleAssistantHandler);
    agent.handleRequest(intentMap);
  });
}

module.exports = {
  botDietetica,
};
