require("dotenv").config();

const { TW_sendMessage } = require("./send/sendMessage");
const express = require("express");
const cors = require("cors");

const {createMessage} = require("./twilio/enviaWhatsApp");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
const port = process.env.PORT || 3000;

// API Twilio
app.get("/sendMsg", TW_sendMessage);
app.get("/sendMsgLibre", createMessage);

// API DF
app.get("/", (req, res) => {
  res.send("Jalou beibí !!");
});


const server = require("http").Server(app);
server.listen(port, () => {
  console.log(`🟢  El server esta listo por el puerto ${port}`);
});
