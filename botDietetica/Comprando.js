const { getProductoPorCodigo } = require("./consultaProductos");
const { sendMsg } = require("../wsp/wsp");

function loopProductos(arrayComraCompuesta) {
  return new Promise(async (resolve) => {
    let precio = 0;
    let mensaje = "";
    for (const element of arrayComraCompuesta) {
      const { number, UnidadDeMedida, ProductosPorUnidadDeMedida } = element;

      const producto = await getProductoPorCodigo(
        3012,
        ProductosPorUnidadDeMedida
      );
      if (producto.resultado) {
        if ((mensaje = "")) {
          mensaje = "Se agregaron los siguientes productos a la compra:" + "/n";
        }
        const precioProducto = parseFloat(producto.respuesta.pr_precio);
        precio = precio + precioProducto * number;
        mensaje =
          mensaje +
          number +
          " " +
          UnidadDeMedida +
          " " +
          producto.respuesta.pr_producto +
          " $" +
          precioProducto * number +
          "/n";
        /* console.log(
          number,
          UnidadDeMedida,
          ProductosPorUnidadDeMedida,
          producto.respuesta.pr_precio
        ); */
      } else {
        console.log(producto.respuesta);
      }
    }
    resolve({ precio, mensaje });
  });
}

async function Comprando(agent) {
  const arrayComraCompuesta = agent.parameters.compra_compuesta;
  // obtener cada uno de los elementos de arrayComraCompuesta
  //let { precio, mensaje } = await loopProductos(arrayComraCompuesta);

  let precio = 0;
  let mensaje = "";
  for (const element of arrayComraCompuesta) {
    const { number, UnidadDeMedida, ProductosPorUnidadDeMedida } = element;
    const producto = await getProductoPorCodigo(
      3012,
      ProductosPorUnidadDeMedida
    );
    if (producto.resultado) {
      if (mensaje == "") {
        mensaje = "Se agregaron los siguientes productos a la compra:" + "/n";
      }
      const precioProducto = parseFloat(producto.respuesta.pr_precio);
      precio = precio + precioProducto * number;
      mensaje =
        mensaje +
        number +
        " " +
        UnidadDeMedida +
        " " +
        producto.respuesta.pr_producto +
        " $" +
        precioProducto * number +
        "/n";
      /* console.log(
        number,
        UnidadDeMedida,
        ProductosPorUnidadDeMedida,
        producto.respuesta.pr_precio
      ); */
    }
  }

  if (precio > 0) {
    mensaje = mensaje + ". El precio total de la compra es: $" + precio;
    //sendMsg("5493415027238", mensaje);
    agent.add(`El precio total de la compra es: ${precio}`);
    // agent.add(mensaje);
  } else {
    agent.add(`No se agregaron productos a la compra`);
    mensaje = "No se agregaron productos a la compra";
    //sendMsg("5493415027238", mensaje);
  }
}

module.exports = {
  Comprando,
};
