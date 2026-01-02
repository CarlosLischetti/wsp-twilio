const { client } = require("../config/postgres");

function getProductoPorCodigo(id_cliente, codigoProducto) {
  return new Promise((resolve) => {
    const sql = `select pr_id_producto, pr_producto, pr_descrip, pr_id_rubro, rb_descrip, pr_moneda, pr_precio, pr_imagen
                 from   mn_productos, mn_productos_r
                 where  pr_id_cliente = ${id_cliente}
                 and    pr_codigo     = '${codigoProducto}'
                 and    pr_id_cliente = rb_id_cliente
                 and    pr_id_rubro   = rb_id_rubro`;
    resolve({ resultado: true, respuesta: {pr_precio: 1500, pr_producto: "Harina Integral"} });
    /* try {
      client.query(sql, (error, results) => {
        if (error) {
          resolve({ resultado: false, respuesta: error.message });
        } else {
          if (results.rows.length > 0)
            resolve({ resultado: true, respuesta: results.rows[0] });
          else resolve({ resultado: false, respuesta: { mensaje: "No existe el producto" } });
        }
      });
    } catch (error) {
      resolve({ resultado: false, respuesta: error.message });
    } */
  });
}

module.exports = {
  getProductoPorCodigo,
};
