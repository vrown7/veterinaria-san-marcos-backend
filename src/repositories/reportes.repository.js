// Consultas de los reportes: todo se calcula con los datos guardados en la base.
const pool = require('../config/db');

async function totalAtenciones(desde, hasta) {
  const { rows } = await pool.query(
    'SELECT COUNT(*)::int AS total FROM atenciones WHERE fecha BETWEEN $1 AND $2',
    [desde, hasta],
  );
  return rows[0].total;
}

async function atencionesPorDia(desde, hasta) {
  const { rows } = await pool.query(
    `SELECT TO_CHAR(fecha, 'YYYY-MM-DD') AS fecha, COUNT(*)::int AS total
     FROM atenciones WHERE fecha BETWEEN $1 AND $2 GROUP BY fecha ORDER BY fecha`,
    [desde, hasta],
  );
  return rows;
}

async function citasPorEstado(desde, hasta) {
  const { rows } = await pool.query(
    `SELECT estado, COUNT(*)::int AS total FROM citas WHERE fecha BETWEEN $1 AND $2
     GROUP BY estado ORDER BY total DESC, estado`,
    [desde, hasta],
  );
  return rows;
}

// Pacientes nuevos: mascotas registradas en el período.
async function pacientesNuevos(desde, hasta) {
  const { rows } = await pool.query(
    `SELECT m.id, m.nombre, m.especie, u.nombre || ' ' || u.apellidos AS dueno,
       TO_CHAR(m.creado_en, 'YYYY-MM-DD') AS "fechaRegistro"
     FROM mascotas m JOIN usuarios u ON u.id = m.usuario_id
     WHERE m.creado_en::date BETWEEN $1 AND $2 ORDER BY m.creado_en DESC`,
    [desde, hasta],
  );
  return rows;
}

// Los 5 servicios más pedidos en citas del período (sin contar las canceladas).
async function serviciosMasSolicitados(desde, hasta) {
  const { rows } = await pool.query(
    `SELECT i.servicio_id AS "servicioId", s.nombre, SUM(i.cantidad)::int AS cantidad
     FROM cita_items i JOIN citas c ON c.id = i.cita_id JOIN servicios s ON s.id = i.servicio_id
     WHERE c.fecha BETWEEN $1 AND $2 AND c.estado <> 'Cancelada'
     GROUP BY i.servicio_id, s.nombre ORDER BY cantidad DESC, s.nombre LIMIT 5`,
    [desde, hasta],
  );
  return rows;
}

// Cantidad de citas confirmadas por día, para los próximos días.
async function confirmadasPorDia(desde, hasta) {
  const { rows } = await pool.query(
    `SELECT TO_CHAR(fecha, 'YYYY-MM-DD') AS fecha, COUNT(*)::int AS total
     FROM citas WHERE estado = 'Confirmada' AND fecha BETWEEN $1 AND $2 GROUP BY fecha`,
    [desde, hasta],
  );
  return rows;
}

module.exports = {
  totalAtenciones, atencionesPorDia, citasPorEstado, pacientesNuevos, serviciosMasSolicitados, confirmadasPorDia,
};
