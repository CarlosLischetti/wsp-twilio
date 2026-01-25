import axios from "axios";
import axiosRetry from "axios-retry";
import FormData from "form-data";
import fs from "fs";

axiosRetry(axios, {
  retries: 3,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (error) =>
    axiosRetry.isNetworkError(error) ||
    axiosRetry.isRetryableError(error) ||
    error.code === "ECONNABORTED",
});

async function subirArchivoJson(url, parametros = {}, filePath) {
  return new Promise(async (resolve) => {
    var data = new FormData();
    data.append(
      "fileName",
      fs.createReadStream(filePath),        // "/home/caio/Descargas/4008.json"
    );
    const id_cliente = parametros.id_cliente;
    data.append("id_cliente", id_cliente);   //  "3000"

    var config = {
      method: "post",
      url: url,  // "http://dlksistemas.ar:3999/api/guardarVariablesJSON",
      headers: {
        ...data.getHeaders(),
      },
      data: data,
    };

    axios(config)
      .then(function (response) {
        console.log(JSON.stringify(response.data));
        resolve({
          estado: true,
          respuesta: response.data,
        });
      })
      .catch(function (error) {
        console.log(error);
        console.error("Error_en_ejecutarAPI:", error.message);
        resolve({
          estado: false,
          respuesta: error.response?.data || error.message,
        });
      });
  });
}

export { subirArchivoJson };
