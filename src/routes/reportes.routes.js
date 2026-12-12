const express = require('express');
const router = express.Router();
const reportesController = require('../controllers/reportes.controller');
const { autenticar, permitirRoles } = require('../middlewares/auth.middleware');

// Los reportes son solo para el personal de la clínica.
router.use(autenticar, permitirRoles('Administrador', 'Recepcionista'));

router.get('/atenciones', reportesController.atenciones);
router.get('/criticos', reportesController.criticos);

module.exports = router;
