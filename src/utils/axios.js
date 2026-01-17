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
    return response.data;
  } catch (error) {
    console.error("Error:", error.message);
    return { resultado: false, mensaje: error.message };
  }
}

export async function ejecutarAPI_Gemini(
  url,
  parametros = {},
  fileName = null,
) {
  try {
    // 1. Preparamos el FormData para manejar archivos y parámetros
    const formData = new FormData();

    // 2. Agregamos los parámetros N al FormData
    Object.keys(parametros).forEach((key) => {
      formData.append(key, parametros[key]);
    });

    // 3. Si existe un archivo, lo adjuntamos (asumiendo que fileName es un objeto File/Blob)
    if (fileName) {
      // El campo usualmente se llama 'archivo' o 'file', ajusta según tu API
      formData.append("archivo", fileName);
    }

    // 4. Ejecutamos la petición POST con Axios
    const response = await axios.post(url, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    // 5. Retorno en caso de éxito
    return {
      estado: true,
      respuesta: response.data,
    };
  } catch (error) {
    // 6. Retorno en caso de error
    return {
      estado: false,
      respuesta: error.message,
    };
  }
}

export async function ejecutarAPI_Postman(url, parametros = {}, fileName = null) {
  try {
    let response;

    if (fileName) {
      const formData = new FormData();

      Object.entries(parametros).forEach(([key, value]) => {
        formData.append(key, value);
      });

      //formData.append("file", fs.createReadStream(fileName));

      response = await axios.post(url, formData, {
        headers: formData.getHeaders(),
      });
    } else {
      response = await axios.post(url, parametros, {
        headers: {
          "Content-Type": "application/json",
        },
      });
    }

    return {
      estado: true,
      respuesta: response.data,
    };
  } catch (error) {
    return {
      estado: false,
      respuesta: error.response?.data || error.message,
    };
  }
}

export { ejecutarAPI };
