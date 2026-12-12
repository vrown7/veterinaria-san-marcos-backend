const reportesService = require('../services/reportes.service');

// GET /reportes/atenciones?desde=2026-12-01&hasta=2026-12-31
async function atenciones(req, res) {
  res.status(200).json(await reportesService.atenciones(req.query.desde, req.query.hasta));
}

async function criticos(req, res) {
  res.status(200).json(await reportesService.criticos());
}

module.exports = { atenciones, criticos };
