import path from "path";
import fs from "fs";
import { ejecutarAPI } from "../utils/axios.js";
import { getLinkServidorDB } from "../utils/getLinkServidorDB.js";
import { ReassignedNumberParameters } from "twilio/lib/rest/lookups/v2/query.js";

// crear un map para guardar los datos de los clientes en un objeto
const clientes = new Map();

// funcion para registrar en el map los datos de cada cliente
const setMapCliente = (id_cliente, datosCliente) => {
  clientes.set(id_cliente, datosCliente);
};

// funcion para obtener los datos de un cliente
const getMapCliente = async (id_cliente) => {
  // conviero id_cliente en variable de tipo entero
  id_cliente = parseInt(id_cliente);
  // verifico si existe registro en el map para cargarlo si no existe
  if (!clientes.has(id_cliente)) {
    const respuesta = await ejecutarAPI(getLinkServidorDB("clientes"), {
      id_cliente,
      archivo: "",
    });

    if (respuesta.estado && respuesta.respuesta.registros[0].cl_twl_account_sid) {
      // defino la constante folder y le asigno el path completo de la raiz del proyecto y le agrego "/log"
      const folder = path.join(process.cwd(), `log/${id_cliente}`);
      // si no existe la carpeta folder la creo
      if (!fs.existsSync(folder)) {
        fs.mkdirSync(folder, { recursive: true });
      }
      setMapCliente(id_cliente, respuesta.respuesta.registros[0]);
      return respuesta.respuesta.registros[0];
    } else {
      return null;
    }
  }

  return clientes.get(id_cliente);
};

// funcion para eliminar un cliente
const deleteMapCliente = (id_cliente) => {
  id_cliente = parseInt(id_cliente);
  clientes.delete(id_cliente);
};

export { setMapCliente, getMapCliente, deleteMapCliente };
