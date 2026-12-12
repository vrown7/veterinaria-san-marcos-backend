// Acceso a datos de las categorías del catálogo.
const pool = require('../config/db');

// Cada categoría con la cantidad de servicios que tiene.
const COLUMNAS = `c.id, c.nombre, c.descripcion,
  (SELECT COUNT(*)::int FROM servicios s WHERE s.categoria_id = c.id) AS "totalServicios"`;

async function listar() {
  const { rows } = await pool.query(`SELECT ${COLUMNAS} FROM categorias c ORDER BY c.id`);
  return rows;
}

async function buscarPorId(id) {
  const { rows } = await pool.query(`SELECT ${COLUMNAS} FROM categorias c WHERE c.id = $1`, [id]);
  return rows[0];
}

async function buscarPorNombre(nombre) {
  const { rows } = await pool.query(`SELECT ${COLUMNAS} FROM categorias c WHERE LOWER(c.nombre) = LOWER($1)`, [nombre]);
  return rows[0];
}

async function crear(datos) {
  const { rows } = await pool.query(
    'INSERT INTO categorias (nombre, descripcion) VALUES ($1, $2) RETURNING id',
    [datos.nombre, datos.descripcion],
  );
  return buscarPorId(rows[0].id);
}

async function actualizar(id, datos) {
  await pool.query(
    'UPDATE categorias SET nombre = COALESCE($2, nombre), descripcion = COALESCE($3, descripcion) WHERE id = $1',
    [id, datos.nombre, datos.descripcion],
  );
  return buscarPorId(id);
}

async function eliminar(id) {
  await pool.query('DELETE FROM categorias WHERE id = $1', [id]);
}

module.exports = { listar, buscarPorId, buscarPorNombre, crear, actualizar, eliminar };
