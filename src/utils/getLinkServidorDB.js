import dotenv from "dotenv";
dotenv.config();

const IP_SERVIDOR_DB = process.env.IP_SERVIDOR_DB;
const PUERTO_SERVIDOR_DB = process.env.PUERTO_SERVIDOR_DB;
const linkServidorDB = `http://${IP_SERVIDOR_DB}:${PUERTO_SERVIDOR_DB}/api/`;

function getLinkServidorDB(apiFinal) {
  return linkServidorDB + apiFinal;
}

export { getLinkServidorDB };
