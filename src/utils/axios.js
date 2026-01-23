import axios from "axios";
import axiosRetry from "axios-retry";
import FormData from "form-data";
import fs from "fs";

// Configurar reintentos para axios
axiosRetry(axios, {
  retries: 3,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (error) =>
    axiosRetry.isNetworkError(error) ||
    axiosRetry.isRetryableError(error) ||
    error.code === "ECONNABORTED",
});

async function ejecutarAPI(url, parametros = {}, file) {
  return new Promise(async (resolve) => {
    try {
      const formData = new FormData();

      // Agregar parámetros normales
      Object.keys(parametros).forEach((key) => {
        formData.append(key, parametros[key]);
      });

      // Agregar archivo
      if (file) {
        formData.append("file", fs.createReadStream(file));
        // "file" debe coincidir con el nombre esperado por la API
      }

      const config = {
        method: "post",
        url: url,
        headers: {
          ...formData.getHeaders(),
        },
        data: formData,
      };

      const response = await axios(config);

      resolve({
        estado: true,
        respuesta: response.data,
      });
    } catch (error) {
      resolve({
        estado: false,
        respuesta: error.response?.data || error.message,
      });
    }
  });
}

export { ejecutarAPI };
