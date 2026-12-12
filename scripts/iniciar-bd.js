// Crea o actualiza las tablas (carpeta sql), carga el catálogo inicial y el administrador inicial.
// Se puede volver a ejecutar: no duplica datos y actualiza una base creada en la EP3.
// El correo y la clave del administrador salen del archivo .env, no del código.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const pool = require('../src/config/db');
const { RONDAS_HASH } = require('../src/services/auth.service');

async function iniciar() {
  // Se ejecutan en orden los archivos de la carpeta sql.
  const archivos = ['01_tablas.sql', '02_catalogo_citas.sql', '03_servicios_iniciales.sql', '04_fichas_clinicas.sql'];
  for (const archivo of archivos) {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'sql', archivo), 'utf8');
    await pool.query(sql);
  }
  console.log('Tablas roles, usuarios, categorias, servicios, mascotas, citas, cita_items, atenciones y vacunas listas.');

  const { ADMIN_CORREO, ADMIN_CLAVE } = process.env;
  if (!ADMIN_CORREO || !ADMIN_CLAVE) {
    console.log('Sin ADMIN_CORREO / ADMIN_CLAVE en .env: no se creó el administrador.');
    return;
  }
  const claveHash = await bcrypt.hash(ADMIN_CLAVE, RONDAS_HASH);
  const resultado = await pool.query(
    `INSERT INTO usuarios (run, nombre, apellidos, correo, clave_hash, rol_id, region, comuna, direccion)
     VALUES ($1, $2, $3, $4, $5, (SELECT id FROM roles WHERE nombre = 'Administrador'), $6, $7, $8)
     ON CONFLICT (correo) DO NOTHING`,
    ['123456785', 'Daniela', 'Rojas Fuentes', ADMIN_CORREO.toLowerCase(), claveHash,
      "Región del Libertador Gral. Bernardo O'Higgins", 'Rancagua', "Av. Libertador Bernardo O'Higgins 1234"],
  );
  console.log(resultado.rowCount === 1 ? 'Administrador inicial creado.' : 'El administrador ya existía.');
}

iniciar()
  .catch((error) => {
    console.error('No se pudo iniciar la base de datos:', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
