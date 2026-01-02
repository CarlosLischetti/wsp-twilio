const { sendMsg } = require("./wsp");

function enviarMensaje(req, res) {
  const { number } = req.body;

  if (isNaN(number) || number == "" || number.length < 5) {
    res.send("Error en el número de teléfono: " + number);
    return;
  }

  let { id_cliente } = req.body;
  const { message, file } = req.body;

  // si la longitud de message es 0 y la longitud de file es 0 envio un mensaje de error
  if (!message && file == "") {
    res.send("No se envia mensaje por falta de Texto y Archivo");
    return;
  }
  id_cliente = parseInt(id_cliente);
  try {
    sendMsg(number, message);
    res.send("Enviado OK ");
  } catch (error) {
    res.send("Error al enviar mensaje: " + error);
  }
}

module.exports = { enviarMensaje };
