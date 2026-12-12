const express = require('express');
const router = express.Router();
const mascotasController = require('../controllers/mascotas.controller');
const { autenticar } = require('../middlewares/auth.middleware');

// Avisos de vacunas por vencer: el dueño ve los de sus mascotas; el personal, todos.
router.get('/avisos', autenticar, mascotasController.avisosVacunas);

module.exports = router;
