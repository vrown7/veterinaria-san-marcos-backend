const serviciosService = require('../services/servicios.service');
const ErrorApi = require('../utils/ErrorApi');

function leerId(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new ErrorApi(400, 'El id debe ser un número entero positivo');
  return id;
}

// GET /servicios?categoriaId=2 filtra por categoría.
async function listar(req, res) {
  const categoriaId = req.query.categoriaId === undefined ? undefined : Number(req.query.categoriaId);
  if (categoriaId !== undefined && !(Number.isInteger(categoriaId) && categoriaId > 0)) {
    throw new ErrorApi(400, 'categoriaId debe ser un número entero positivo');
  }
  res.status(200).json(await serviciosService.listar(categoriaId));
}

async function obtener(req, res) {
  res.status(200).json(await serviciosService.obtener(leerId(req)));
}

async function crear(req, res) {
  res.status(201).json(await serviciosService.crear(req.body || {}));
}

async function modificar(req, res) {
  res.status(200).json(await serviciosService.modificar(leerId(req), req.body || {}));
}

async function eliminar(req, res) {
  await serviciosService.eliminar(leerId(req));
  res.status(204).send();
}

module.exports = { listar, obtener, crear, modificar, eliminar };
