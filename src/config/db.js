// Conexión a PostgreSQL separada de los controladores.
// Los datos salen de variables de entorno, nunca del código.
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

// Con RDS la conexión va cifrada y se valida el certificado del servidor con el
// bundle oficial de AWS (archivo DB_SSL_CA). Así nadie puede hacerse pasar por la base.
function opcionesSsl() {
  if (process.env.DB_SSL === 'false') return false;
  const archivo = path.resolve(__dirname, '..', '..', process.env.DB_SSL_CA || 'certs/global-bundle.pem');
  if (!fs.existsSync(archivo)) {
    throw new Error(`No se encontró el certificado de RDS en ${archivo}. Descárgalo como indica el README.`);
  }
  return { ca: fs.readFileSync(archivo, 'utf8'), rejectUnauthorized: true };
}

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: opcionesSsl(),
});

module.exports = pool;
