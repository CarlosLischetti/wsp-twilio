import axios from "axios";
import axiosRetry from "axios-retry";
import qs from "qs";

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
  return new Promise(async (resolve, reject) => {
    var data = qs.stringify(parametros);
    var config = {
      method: "post",
      url: url, 
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      data: data,
    };

    await axios(config)
      .then(function (response) {
        resolve({
          estado: true,
          respuesta: response.data,
        });
      })
      .catch(function (error) {
        resolve({
          estado: false,
          respuesta: error.response?.data || error.message,
        });
      });
  });
}

export { ejecutarAPI };
