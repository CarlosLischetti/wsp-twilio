const fs = require("fs");

function mostrarQR(client, id_cliente) {
  return new Promise(async (resolve, reject) => {
    try {
      if (!client.pupPage) {
        throw new Error(
          "No se pudo obtener el QR: La propiedad pupPage es nula o indefinida"
        );
      }
      const isPageClosed = await client.pupPage.isClosed();
      if (isPageClosed) {
        throw new Error("No se pudo obtener el QR: La página está cerrada");
      }
      const archivoImagen = await client.pupPage.screenshot();
      fs.writeFile(
        `/var/www/wsp_capturas/${id_cliente}.jpg`,
        archivoImagen,
        (err) => {
          if (err) {
            resolve({
              resultado: false,
              mensaje: "Error al guardar la imagen: " + err,
            });
          } else {
            resolve({
              resultado: true,
              mensaje: `/var/www/wsp_capturas/${id_cliente}.jpg`,
            });
          }
        }
      );
    } catch (error) {
      resolve({ resultado: false, mensaje: error.message });
    }
  });
}
module.exports = {
  mostrarQR,
};
