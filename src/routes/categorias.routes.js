const express = require('express');
const router = express.Router();
const categoriasController = require('../controllers/categorias.controller');
const { autenticar, permitirRoles } = require('../middlewares/auth.middleware');

// Consultar es público (el catálogo filtra por categoría); modificar es solo del Administrador.
router.get('/', categoriasController.listar);
router.get('/:id', categoriasController.obtener);
router.post('/', autenticar, permitirRoles('Administrador'), categoriasController.crear);
router.put('/:id', autenticar, permitirRoles('Administrador'), categoriasController.modificar);
router.delete('/:id', autenticar, permitirRoles('Administrador'), categoriasController.eliminar);

module.exports = router;
