import { ejecutarAPI } from "./axios.js";
import { getLinkServidorDB } from "./getLinkServidorDB.js";

function getVariablesMensajesPendientes(id_cliente, id_proceso) {
  return new Promise(async (resolve) => {
    const respuesta = await ejecutarAPI(
      getLinkServidorDB("getVariablesPendientes"),
      {
        id_cliente,
        id_proceso,
      },
    );
    resolve(respuesta);
  });
}

export { getVariablesMensajesPendientes };
