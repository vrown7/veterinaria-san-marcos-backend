const express = require('express');
const router = express.Router();
const mascotasController = require('../controllers/mascotas.controller');
const { autenticar, permitirRoles } = require('../middlewares/auth.middleware');

// Todas las rutas exigen un JWT. El servicio revisa que el dueño solo use sus mascotas.
router.use(autenticar);

router.get('/', mascotasController.listar);
router.post('/', mascotasController.crear);
router.get('/:id', mascotasController.obtener);
router.put('/:id', mascotasController.modificar);
router.delete('/:id', mascotasController.eliminar);
router.get('/:id/historial', mascotasController.historial);
// Solo el personal registra atenciones (diagnóstico, vacunas, medicamentos...).
router.post('/:id/atenciones', permitirRoles('Administrador', 'Recepcionista'), mascotasController.registrarAtencion);

module.exports = router;
