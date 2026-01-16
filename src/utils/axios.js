import axios from "axios";
import axiosRetry from "axios-retry";
import qs from "qs";
import FormData from "form-data";
import fs from "fs";

// Configurar reintentos para axios: hasta 3 veces, con backoff exponencial
axiosRetry(axios, {
  retries: 3,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (error) =>
    axiosRetry.isNetworkError(error) || // errores de red
    axiosRetry.isRetryableError(error) || // errores 5xx
    error.code === "ECONNABORTED",
});

 async function ejecutarAPI(url, parametros = {}, fileName) {
  try {
    const form = new FormData();

    if (fileName != undefined) {
      form.append("fileName", fs.createReadStream(fileName));
    }

    for (const [key, value] of Object.entries(parametros)) {
      form.append(key, value);
    }

    const response = await axios.post(url, form, {
      headers: {
        ...form.getHeaders(),
      },
    });
    return response.data
  } catch (error) {
    console.error("Error:", error.message);
    return {resultado: false, mensaje: error.message}
  }
}

export { ejecutarAPI };