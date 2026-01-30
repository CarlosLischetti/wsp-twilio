import { ejecutarAPI } from "../utils/axios.js";
import { getLinkServidorDB } from "../utils/getLinkServidorDB.js";

function grabarMensaje(datosMensaje) {
  return ejecutarAPI(getLinkServidorDB("guardarMensajeTw"), datosMensaje);
}

export { grabarMensaje };
