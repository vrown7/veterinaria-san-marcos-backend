const ErrorApi = require('./ErrorApi');

// Lee un id de la URL (por ejemplo /mascotas/:id) y responde 400 si no es un entero positivo.
function leerId(req, nombre = 'id') {
  const id = Number(req.params[nombre]);
  if (!Number.isInteger(id) || id <= 0) throw new ErrorApi(400, 'El id debe ser un número entero positivo');
  return id;
}

module.exports = { leerId };
