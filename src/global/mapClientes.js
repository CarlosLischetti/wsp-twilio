import { ejecutarAPI_Postman } from "../utils/axios.js";
import { getLinkServidorDB } from "../utils/getLinkServidorDB.js";

// crear un map para guardar los datos de los clientes en un objeto
const clientes = new Map();

// funcion para registrar en el map los datos de cada cliente
const setMapCliente = (idCliente, datosCliente) => {
  clientes.set(idCliente, datosCliente);
};

// funcion para obtener los datos de un cliente
const getMapCliente = async (idCliente) => {
  // verifico si existe registro en el map para cargarlo si no existe
  if (!clientes.has(idCliente)) {
    const respuesta = await ejecutarAPI_Postman(
      getLinkServidorDB("clientes"),
      { idCliente }
    );
    console.log(respuesta);
  }

  return clientes.get(idCliente);
};

// funcion para eliminar un cliente
const deleteMapCliente = (idCliente) => {
  clientes.delete(idCliente);
};

export { setMapCliente, getMapCliente, deleteMapCliente };
