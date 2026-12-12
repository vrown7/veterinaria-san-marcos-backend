// Acceso a datos de mascotas, atenciones (registros clínicos) y vacunas.
const pool = require('../config/db');

// Cada mascota con el nombre de su dueño.
const COLUMNAS = `m.id, m.usuario_id AS "usuarioId", u.nombre || ' ' || u.apellidos AS dueno, m.nombre, m.especie,
  m.raza, m.sexo, TO_CHAR(m.fecha_nacimiento, 'YYYY-MM-DD') AS "fechaNacimiento", m.peso::float AS peso,
  m.observaciones, m.creado_en AS "creadoEn"`;
const DESDE = 'FROM mascotas m JOIN usuarios u ON u.id = m.usuario_id';

// Todas las mascotas, o solo las de un dueño si se indica usuarioId.
async function listar(usuarioId) {
  const { rows } = usuarioId
    ? await pool.query(`SELECT ${COLUMNAS} ${DESDE} WHERE m.usuario_id = $1 ORDER BY m.nombre`, [usuarioId])
    : await pool.query(`SELECT ${COLUMNAS} ${DESDE} ORDER BY m.nombre`);
  return rows;
}

async function buscarPorId(id, cliente = pool) {
  const { rows } = await cliente.query(`SELECT ${COLUMNAS} ${DESDE} WHERE m.id = $1`, [id]);
  return rows[0];
}

async function crear(datos) {
  const { rows } = await pool.query(
    `INSERT INTO mascotas (usuario_id, nombre, especie, raza, sexo, fecha_nacimiento, peso, observaciones)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id`,
    [datos.usuarioId, datos.nombre, datos.especie, datos.raza, datos.sexo, datos.fechaNacimiento,
      datos.peso, datos.observaciones],
  );
  return buscarPorId(rows[0].id);
}

async function actualizar(id, datos) {
  // COALESCE deja el valor actual cuando el campo no viene.
  await pool.query(
    `UPDATE mascotas SET
       nombre = COALESCE($2, nombre),
       especie = COALESCE($3, especie),
       raza = COALESCE($4, raza),
       sexo = COALESCE($5, sexo),
       fecha_nacimiento = COALESCE($6, fecha_nacimiento),
       peso = COALESCE($7, peso),
       observaciones = COALESCE($8, observaciones)
     WHERE id = $1`,
    [id, datos.nombre, datos.especie, datos.raza, datos.sexo, datos.fechaNacimiento, datos.peso, datos.observaciones],
  );
  return buscarPorId(id);
}

async function eliminar(id) {
  await pool.query('DELETE FROM mascotas WHERE id = $1', [id]);
}

// Cuántas citas, atenciones y vacunas tiene (una mascota con historial no se borra).
async function contarHistorial(id) {
  const { rows } = await pool.query(
    `SELECT (SELECT COUNT(*) FROM citas WHERE mascota_id = $1)
          + (SELECT COUNT(*) FROM atenciones WHERE mascota_id = $1)
          + (SELECT COUNT(*) FROM vacunas WHERE mascota_id = $1) AS total`,
    [id],
  );
  return Number(rows[0].total);
}

// ---- Historial clínico ----

async function listarAtenciones(mascotaId) {
  const { rows } = await pool.query(
    `SELECT a.id, a.cita_id AS "citaId", TO_CHAR(a.fecha, 'YYYY-MM-DD') AS fecha, a.motivo, a.diagnostico,
       a.tratamiento, a.medicamentos, a.peso::float AS peso,
       TO_CHAR(a.proximo_control, 'YYYY-MM-DD') AS "proximoControl",
       u.nombre || ' ' || u.apellidos AS "registradoPor"
     FROM atenciones a JOIN usuarios u ON u.id = a.registrado_por
     WHERE a.mascota_id = $1 ORDER BY a.fecha DESC, a.id DESC`,
    [mascotaId],
  );
  return rows;
}

const COLUMNAS_VACUNA = `v.id, v.mascota_id AS "mascotaId", v.atencion_id AS "atencionId", v.nombre,
  TO_CHAR(v.fecha_aplicacion, 'YYYY-MM-DD') AS "fechaAplicacion",
  TO_CHAR(v.fecha_vencimiento, 'YYYY-MM-DD') AS "fechaVencimiento",
  (v.fecha_vencimiento - CURRENT_DATE) AS "diasParaVencer"`;

async function listarVacunas(mascotaId) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNAS_VACUNA} FROM vacunas v WHERE v.mascota_id = $1 ORDER BY v.fecha_aplicacion DESC, v.id DESC`,
    [mascotaId],
  );
  return rows;
}

// Registra la atención dentro de una transacción (cliente con BEGIN ya abierto).
async function crearAtencion(cliente, datos) {
  const { rows } = await cliente.query(
    `INSERT INTO atenciones (mascota_id, cita_id, registrado_por, fecha, motivo, diagnostico, tratamiento,
       medicamentos, peso, proximo_control)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [datos.mascotaId, datos.citaId, datos.registradoPor, datos.fecha, datos.motivo, datos.diagnostico,
      datos.tratamiento, datos.medicamentos, datos.peso, datos.proximoControl],
  );
  return rows[0].id;
}

async function crearVacuna(cliente, vacuna) {
  await cliente.query(
    `INSERT INTO vacunas (mascota_id, atencion_id, nombre, fecha_aplicacion, fecha_vencimiento)
     VALUES ($1, $2, $3, $4, $5)`,
    [vacuna.mascotaId, vacuna.atencionId, vacuna.nombre, vacuna.fechaAplicacion, vacuna.fechaVencimiento],
  );
}

// El peso de la última atención queda como peso actual de la mascota.
async function actualizarPeso(cliente, mascotaId, peso) {
  await cliente.query('UPDATE mascotas SET peso = $2 WHERE id = $1', [mascotaId, peso]);
}

// Avisos: la última vacuna de cada tipo por mascota que vence dentro de "dias" días (o ya venció).
// Con usuarioId solo las mascotas de ese dueño.
async function vacunasPorVencer(dias, usuarioId) {
  const { rows } = await pool.query(
    `SELECT * FROM (
       SELECT DISTINCT ON (v.mascota_id, LOWER(v.nombre)) ${COLUMNAS_VACUNA}, m.nombre AS mascota,
         u.nombre || ' ' || u.apellidos AS dueno
       FROM vacunas v JOIN mascotas m ON m.id = v.mascota_id JOIN usuarios u ON u.id = m.usuario_id
       WHERE ($2::int IS NULL OR m.usuario_id = $2)
       ORDER BY v.mascota_id, LOWER(v.nombre), v.fecha_vencimiento DESC
     ) ultimas
     WHERE "diasParaVencer" <= $1
     ORDER BY "fechaVencimiento"`,
    [dias, usuarioId ?? null],
  );
  return rows;
}

module.exports = {
  listar, buscarPorId, crear, actualizar, eliminar, contarHistorial,
  listarAtenciones, listarVacunas, crearAtencion, crearVacuna, actualizarPeso, vacunasPorVencer,
};
