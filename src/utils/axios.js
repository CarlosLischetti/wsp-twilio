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

async function ejecutarAPI(url, parametros = {}, filePath) {
  try {
    // 🔹 SIN archivo → urlencoded
    if (!filePath) {
      const data = new URLSearchParams(parametros);

      const response = await axios.post(url, data.toString(), {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        timeout: 60000,
      });

      return { estado: true, respuesta: response.data };
    }

    // 🔹 CON archivo → multipart
    const formData = new FormData();

    for (const key in parametros) {
      formData.append(key, parametros[key]);
    }

    formData.append("file", fs.createReadStream(filePath));

    const response = await axios.post(url, formData, {
      headers: { ...formData.getHeaders() },
      timeout: 120000,
      maxBodyLength: Infinity,
    });

    return { estado: true, respuesta: response.data };
  } catch (error) {
    return {
      estado: false,
      respuesta: error.response?.data || error.message,
    };
  }
}

async function ejecutarAPI_Respaldo(url, parametros = {}, file) {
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
      console.error("Error_en_ejecutarAPI:", error.message);
      resolve({
        estado: false,
        respuesta: error.response?.data || error.message,
      });
    }
  });
}

export { ejecutarAPI };
