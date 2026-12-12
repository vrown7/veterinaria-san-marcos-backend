// Servicio de categorías: reglas para crear, modificar y eliminar categorías del catálogo.
const categoriasRepository = require('../repositories/categorias.repository');
const ErrorApi = require('../utils/ErrorApi');
const { validarCategoria } = require('../utils/validaciones');

const texto = (valor) => (valor === undefined ? undefined : String(valor).trim());

function listar() {
  return categoriasRepository.listar();
}

async function obtener(id) {
  const categoria = await categoriasRepository.buscarPorId(id);
  if (!categoria) throw new ErrorApi(404, 'Categoría no encontrada');
  return categoria;
}

async function crear(datos) {
  const errores = validarCategoria(datos);
  if (Object.keys(errores).length > 0) throw new ErrorApi(400, 'Datos inválidos', errores);
  const nombre = texto(datos.nombre);
  if (await categoriasRepository.buscarPorNombre(nombre)) throw new ErrorApi(409, 'Ya existe una categoría con ese nombre');
  return categoriasRepository.crear({ nombre, descripcion: texto(datos.descripcion) ?? '' });
}

async function modificar(id, datos) {
  const errores = validarCategoria(datos, true);
  if (Object.keys(errores).length > 0) throw new ErrorApi(400, 'Datos inválidos', errores);
  const existente = await obtener(id);
  const nombre = texto(datos.nombre);
  if (nombre && nombre.toLowerCase() !== existente.nombre.toLowerCase()
    && (await categoriasRepository.buscarPorNombre(nombre))) {
    throw new ErrorApi(409, 'Ya existe una categoría con ese nombre');
  }
  return categoriasRepository.actualizar(id, { nombre, descripcion: texto(datos.descripcion) });
}

async function eliminar(id) {
  const categoria = await obtener(id);
  // Una categoría con servicios no se borra: esos servicios quedarían sin categoría.
  if (categoria.totalServicios > 0) {
    throw new ErrorApi(409, 'No se puede eliminar: la categoría tiene servicios. Muévelos a otra categoría primero.');
  }
  await categoriasRepository.eliminar(id);
}

module.exports = { listar, obtener, crear, modificar, eliminar };
