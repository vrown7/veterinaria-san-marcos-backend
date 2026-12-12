// Reportes de atención e ítems críticos de disponibilidad (solo para el personal).
const reportesRepository = require('../repositories/reportes.repository');
const serviciosRepository = require('../repositories/servicios.repository');
const ErrorApi = require('../utils/ErrorApi');
const { fechaValida, HORARIOS } = require('../utils/validaciones');

// Un día está en estado crítico cuando le quedan 4 horarios libres o menos.
const UMBRAL_HORARIOS_LIBRES = 4;
const DIAS_AGENDA = 7;

const aTexto = (fecha) => fecha.toISOString().slice(0, 10);

// Reporte de un período. Si no se indica, es desde el día 1 del mes actual hasta hoy.
async function atenciones(desde, hasta) {
  const hoy = new Date();
  const inicio = desde || aTexto(new Date(Date.UTC(hoy.getFullYear(), hoy.getMonth(), 1)));
  const fin = hasta || aTexto(hoy);
  if (!fechaValida(inicio) || !fechaValida(fin)) throw new ErrorApi(400, 'Las fechas deben tener formato AAAA-MM-DD');
  if (inicio > fin) throw new ErrorApi(400, 'La fecha "desde" no puede ser posterior a "hasta"');

  const [total, porDia, porEstado, nuevos, masSolicitados] = await Promise.all([
    reportesRepository.totalAtenciones(inicio, fin),
    reportesRepository.atencionesPorDia(inicio, fin),
    reportesRepository.citasPorEstado(inicio, fin),
    reportesRepository.pacientesNuevos(inicio, fin),
    reportesRepository.serviciosMasSolicitados(inicio, fin),
  ]);
  return {
    desde: inicio,
    hasta: fin,
    totalAtenciones: total,
    atencionesPorDia: porDia,
    citasPorEstado: porEstado,
    pacientesNuevos: { total: nuevos.length, mascotas: nuevos },
    serviciosMasSolicitados: masSolicitados,
  };
}

// Próximos días de atención (lunes a sábado) desde mañana.
function proximosDias() {
  const dias = [];
  const dia = new Date();
  while (dias.length < DIAS_AGENDA) {
    dia.setDate(dia.getDate() + 1);
    if (dia.getDay() !== 0) dias.push(aTexto(new Date(Date.UTC(dia.getFullYear(), dia.getMonth(), dia.getDate()))));
  }
  return dias;
}

// Ítems críticos de disponibilidad: servicios con pocos cupos y días con la agenda casi llena.
async function criticos() {
  const dias = proximosDias();
  const [servicios, confirmadas] = await Promise.all([
    serviciosRepository.listarCriticos(),
    reportesRepository.confirmadasPorDia(dias[0], dias[dias.length - 1]),
  ]);
  const agenda = dias.map((fecha) => {
    const ocupados = confirmadas.find((d) => d.fecha === fecha)?.total ?? 0;
    const libres = HORARIOS.length - ocupados;
    return { fecha, horariosLibres: libres, horariosTotales: HORARIOS.length, critico: libres <= UMBRAL_HORARIOS_LIBRES };
  });
  return { servicios, agenda, umbralHorariosLibres: UMBRAL_HORARIOS_LIBRES };
}

module.exports = { atenciones, criticos };
