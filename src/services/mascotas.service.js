// Servicio de mascotas y fichas clínicas.
// El dueño gestiona solo sus mascotas y ve su historial; el personal (Administrador o
// Recepcionista) ve todas las fichas y registra las atenciones y vacunas.
const pool = require('../config/db');
const mascotasRepository = require('../repositories/mascotas.repository');
const usuariosRepository = require('../repositories/usuarios.repository');
const citasRepository = require('../repositories/citas.repository');
const ErrorApi = require('../utils/ErrorApi');
const { validarMascota, validarAtencion } = require('../utils/validaciones');

const esPersonal = (usuario) => usuario.rol === 'Administrador' || usuario.rol === 'Recepcionista';
const texto = (valor) => (valor === undefined ? undefined : String(valor).trim());
const numeroOpcional = (valor) => (valor === undefined || valor === null || valor === '' ? undefined : Number(valor));

function limpiar(datos) {
  return {
    nombre: texto(datos.nombre),
    especie: datos.especie,
    raza: texto(datos.raza),
    sexo: datos.sexo,
    fechaNacimiento: datos.fechaNacimiento || undefined,
    peso: numeroOpcional(datos.peso),
    observaciones: texto(datos.observaciones),
  };
}

// El dueño ve sus mascotas; el personal ve todas o las de un dueño (usuarioId).
function listar(usuario, usuarioId) {
  return mascotasRepository.listar(esPersonal(usuario) ? usuarioId : usuario.id);
}

async function obtener(id, usuario) {
  const mascota = await mascotasRepository.buscarPorId(id);
  if (!mascota) throw new ErrorApi(404, 'Mascota no encontrada');
  // Cambiar el id en la URL no permite ver la mascota de otro dueño.
  if (!esPersonal(usuario) && mascota.usuarioId !== usuario.id) {
    throw new ErrorApi(403, 'No tienes permiso para ver esta mascota');
  }
  return mascota;
}

// El dueño registra sus propias mascotas. El personal registra la ficha indicando el dueño.
async function crear(datos, usuario) {
  const errores = validarMascota(datos);
  if (Object.keys(errores).length > 0) throw new ErrorApi(400, 'Datos inválidos', errores);

  let usuarioId = usuario.id;
  if (esPersonal(usuario)) {
    usuarioId = Number(datos.usuarioId);
    const dueno = Number.isInteger(usuarioId) ? await usuariosRepository.buscarPorId(usuarioId) : undefined;
    if (!dueno || dueno.rol !== 'Dueño de mascota' || !dueno.activo) {
      throw new ErrorApi(400, 'Datos inválidos', { usuarioId: 'Selecciona un dueño de mascota activo.' });
    }
  }
  const mascota = limpiar(datos);
  return mascotasRepository.crear({
    ...mascota,
    usuarioId,
    raza: mascota.raza ?? '',
    fechaNacimiento: mascota.fechaNacimiento ?? null,
    peso: mascota.peso ?? null,
    observaciones: mascota.observaciones ?? '',
  });
}

async function modificar(id, datos, usuario) {
  await obtener(id, usuario);
  const errores = validarMascota(datos, true);
  if (Object.keys(errores).length > 0) throw new ErrorApi(400, 'Datos inválidos', errores);
  return mascotasRepository.actualizar(id, limpiar(datos));
}

async function eliminar(id, usuario) {
  await obtener(id, usuario);
  // Una mascota con citas o fichas no se borra: se perdería su historial clínico.
  if ((await mascotasRepository.contarHistorial(id)) > 0) {
    throw new ErrorApi(409, 'No se puede eliminar: la mascota tiene citas o historial clínico.');
  }
  await mascotasRepository.eliminar(id);
}

// Ficha completa: datos de la mascota, atenciones y vacunas.
async function historial(id, usuario) {
  const mascota = await obtener(id, usuario);
  const [atenciones, vacunas] = await Promise.all([
    mascotasRepository.listarAtenciones(id),
    mascotasRepository.listarVacunas(id),
  ]);
  return { mascota, atenciones, vacunas };
}

// El personal registra la atención de una consulta, con las vacunas aplicadas.
// Si viene de una cita confirmada de esta mascota, la cita queda "Atendida".
async function registrarAtencion(id, datos, usuario) {
  await obtener(id, usuario);
  const errores = validarAtencion(datos);
  if (Object.keys(errores).length > 0) throw new ErrorApi(400, 'Datos inválidos', errores);

  const fecha = datos.fecha || new Date().toISOString().slice(0, 10);
  const citaId = numeroOpcional(datos.citaId);
  const peso = numeroOpcional(datos.peso);

  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    if (citaId !== undefined) {
      const cita = await citasRepository.buscarPorId(citaId, cliente);
      if (!cita || cita.mascotaId !== id) throw new ErrorApi(400, 'Datos inválidos', { citaId: 'La cita no es de esta mascota.' });
      if (cita.estado !== 'Confirmada') throw new ErrorApi(409, 'Solo se registra la atención de una cita confirmada');
      await citasRepository.cambiarEstado(citaId, 'Atendida', cliente);
    }
    const atencionId = await mascotasRepository.crearAtencion(cliente, {
      mascotaId: id,
      citaId: citaId ?? null,
      registradoPor: usuario.id,
      fecha,
      motivo: texto(datos.motivo),
      diagnostico: texto(datos.diagnostico),
      tratamiento: texto(datos.tratamiento) ?? '',
      medicamentos: texto(datos.medicamentos) ?? '',
      peso: peso ?? null,
      proximoControl: datos.proximoControl || null,
    });
    for (const vacuna of datos.vacunas || []) {
      await mascotasRepository.crearVacuna(cliente, {
        mascotaId: id,
        atencionId,
        nombre: texto(vacuna.nombre),
        fechaAplicacion: fecha,
        fechaVencimiento: vacuna.fechaVencimiento,
      });
    }
    if (peso !== undefined) await mascotasRepository.actualizarPeso(cliente, id, peso);
    await cliente.query('COMMIT');
  } catch (error) {
    await cliente.query('ROLLBACK');
    // cita_id es único: una cita no puede tener dos atenciones.
    if (error.code === '23505') throw new ErrorApi(409, 'Esa cita ya tiene una atención registrada');
    throw error;
  } finally {
    cliente.release();
  }
  return historial(id, usuario);
}

// Avisos de vacunas que vencen dentro de "dias" días (o ya vencieron).
// El dueño recibe solo los de sus mascotas.
function avisosVacunas(usuario, dias = 30) {
  return mascotasRepository.vacunasPorVencer(dias, esPersonal(usuario) ? undefined : usuario.id);
}

module.exports = { listar, obtener, crear, modificar, eliminar, historial, registrarAtencion, avisosVacunas };
