const { Client, LocalAuth } = require("whatsapp-web.js");
const { mostrarQR } = require("./mostrarQR");

//const client = new Client();
// const client = new Client({
//   authStrategy: new LocalAuth({ clientId: `client_${3012}` }), // Para multisesion
// });

// const client = new Client({
//     authStrategy: new LocalAuth()
// });

// const client = new Client({
//     webVersionCache: {
//         type: 'remote',
//         remotePath: 'https://docs.wwebjs.dev/Client.html#getWWebVersion', // Use the appropriate WhatsApp version URL
//     },
// });

// const client = new Client({
//     authStrategy: new LocalAuth(),
//     puppeteer: {
//         headless: true,
//         args: ['--no-sandbox', '--disable-setuid-sandbox']
//     }
// });

// const client = new Client({
//     authStrategy: new LocalAuth(),
//     // proxyAuthentication: { username: 'username', password: 'password' },
//     puppeteer: {
//         // args: ['--proxy-server=proxy-server-that-requires-authentication.example.com'],
//         headless: true,
//         //args: ['--no-sandbox', '--disable-setuid-sandbox']
//     }
// });

const client = new Client({
  authStrategy: new LocalAuth(),
  webVersionCache: {
    remotePath:
      "https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2410.1.html",
    type: "remote",
  },
});

client.on("qr", (qr) => {
  mostrarQR(client, 3012);

  console.log("QR RECEIVED", qr);
});

client.on("ready", () => {
  console.log("Client is ready!");
  //const numero = client.info.wid.user + '@c.us';
  const numero = client.info.wid.user;
  sendMsg(numero, 'Dispositivo Vinculado');
});

client.on("message", (msg) => {
  if (msg.body == "!ping") {
    msg.reply("pong");
  }
});

client.on("message_create", (msg) => {
  console.log("MMMMMMensaje Creado", msg.body);
});

function incializarWhatsapp() {
  client.initialize();
}

function sendMsg(numero, mensaje) {
  // si numero no termina con '@c.us' se lo agrego
  if (!numero.endsWith("@c.us")) {
    numero = numero + "@c.us";
  };
  client.sendMessage(numero, mensaje);
}

module.exports = {
  incializarWhatsapp,
  sendMsg,
};
