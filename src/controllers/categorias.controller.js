const categoriasService = require('../services/categorias.service');
const { leerId } = require('../utils/parametros');

async function listar(req, res) {
  res.status(200).json(await categoriasService.listar());
}

async function obtener(req, res) {
  res.status(200).json(await categoriasService.obtener(leerId(req)));
}

async function crear(req, res) {
  res.status(201).json(await categoriasService.crear(req.body || {}));
}

async function modificar(req, res) {
  res.status(200).json(await categoriasService.modificar(leerId(req), req.body || {}));
}

async function eliminar(req, res) {
  await categoriasService.eliminar(leerId(req));
  res.status(204).send();
}

module.exports = { listar, obtener, crear, modificar, eliminar };
