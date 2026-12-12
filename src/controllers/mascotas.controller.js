const mascotasService = require('../services/mascotas.service');
const ErrorApi = require('../utils/ErrorApi');
const { leerId } = require('../utils/parametros');

// GET /mascotas?usuarioId=5: el personal puede filtrar por dueño.
async function listar(req, res) {
  const usuarioId = req.query.usuarioId === undefined ? undefined : Number(req.query.usuarioId);
  if (usuarioId !== undefined && !(Number.isInteger(usuarioId) && usuarioId > 0)) {
    throw new ErrorApi(400, 'usuarioId debe ser un número entero positivo');
  }
  res.status(200).json(await mascotasService.listar(req.usuario, usuarioId));
}

async function obtener(req, res) {
  res.status(200).json(await mascotasService.obtener(leerId(req), req.usuario));
}

async function crear(req, res) {
  res.status(201).json(await mascotasService.crear(req.body || {}, req.usuario));
}

async function modificar(req, res) {
  res.status(200).json(await mascotasService.modificar(leerId(req), req.body || {}, req.usuario));
}

async function eliminar(req, res) {
  await mascotasService.eliminar(leerId(req), req.usuario);
  res.status(204).send();
}

async function historial(req, res) {
  res.status(200).json(await mascotasService.historial(leerId(req), req.usuario));
}

async function registrarAtencion(req, res) {
  res.status(201).json(await mascotasService.registrarAtencion(leerId(req), req.body || {}, req.usuario));
}

// GET /vacunas/avisos?dias=30
async function avisosVacunas(req, res) {
  const dias = req.query.dias === undefined ? 30 : Number(req.query.dias);
  if (!(Number.isInteger(dias) && dias >= 0 && dias <= 365)) throw new ErrorApi(400, 'dias debe ser un entero entre 0 y 365');
  res.status(200).json(await mascotasService.avisosVacunas(req.usuario, dias));
}

module.exports = { listar, obtener, crear, modificar, eliminar, historial, registrarAtencion, avisosVacunas };
