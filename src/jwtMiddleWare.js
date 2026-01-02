async function jwtMiddleware(req, res, next) {
  const token = req.headers["authorization"];
  let id_cliente = parseInt(req.body.id_cliente);
  if (!id_cliente) {
    id_cliente = parseInt(req.params.id_cliente);
  }
  if (!id_cliente) {
    return res.status(401).json({
      message: "No se ha enviado el Código de Cliente",
    });
  } else if (!token)
    return res.status(401).json({
      message: "No se ha enviado el TOKEN",
    });
  else {
    await getUserByID(id_cliente).then((result) => {
      if (result) {
        const claveToken = result.cl_cs;
        const token2 = token.replace("Bearer ", "");
        jwt.verify(token2, claveToken, (err, decoded) => {
          if (err) {
            return res.status(401).json({
              message: "Token Invalido",
            });
          } else {
            req.usuario = decoded;
            next();
          }
        });
      } else {
        return res.status(401).json({
          message: "No se encuentran los datos del cliente",
        });
      }
    });
  }
}
module.exports = {
  jwtMiddleware,
};
