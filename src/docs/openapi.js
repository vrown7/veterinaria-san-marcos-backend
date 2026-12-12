// Especificación OpenAPI de la API. Swagger UI la muestra en /api/docs.
// Debe mantenerse igual al comportamiento real de las rutas.

const usuarioEjemplo = {
  id: 2,
  run: '111111111',
  nombre: 'Ana',
  apellidos: 'Pérez Soto',
  correo: 'ana@gmail.com',
  rol: 'Dueño de mascota',
  region: "Región del Libertador Gral. Bernardo O'Higgins",
  comuna: 'Rancagua',
  direccion: 'Los Aromos 455',
  fechaNacimiento: '1998-04-12',
  activo: true,
  creadoEn: '2026-11-16T22:00:00.000Z',
};

// Respuesta de error con un ejemplo propio: cada código muestra su mensaje real.
// En los 400 el ejemplo incluye "detalles" (un mensaje por campo inválido).
const error = (descripcion, detalles, mensaje) => ({
  description: descripcion,
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/Error' },
      example: detalles ? { error: 'Datos inválidos', detalles } : { error: mensaje ?? descripcion },
    },
  },
});

const usuarioOk = (descripcion) => ({
  description: descripcion,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Usuario' } } },
});

const parametroId = { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } };

const servicioOk = (descripcion) => ({
  description: descripcion,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Servicio' } } },
});

const citaOk = (descripcion) => ({
  description: descripcion,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Cita' } } },
});
const conToken = [{ bearerAuth: [] }];
const sinToken = error('Token ausente, inválido o vencido', null, 'Token inválido o vencido');
const sinPermiso = error('Rol insuficiente', null, 'No tienes permiso para esta acción');
const jsonDe = (ref) => ({ 'application/json': { schema: { $ref: `#/components/schemas/${ref}` } } });
const ok = (descripcion, ref) => ({ description: descripcion, content: jsonDe(ref) });
const lista = (descripcion, ref) => ({
  description: descripcion,
  content: { 'application/json': { schema: { type: 'array', items: { $ref: `#/components/schemas/${ref}` } } } },
});
const cuerpo = (ref) => ({ required: true, content: jsonDe(ref) });
const consulta = (name, descripcion, schema = { type: 'integer', minimum: 1 }) => ({ name, in: 'query', required: false, description: descripcion, schema });

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'API Veterinaria San Marcos',
    version: '1.0.0',
    description: 'Backend del proyecto semestral DSY1104 (Forma A). Usuarios, autenticación con JWT y roles, categorías y catálogo de servicios, mascotas, citas, fichas clínicas con vacunas, reportes e ítems críticos.',
  },
  servers: [{ url: '/api/v1' }],
  tags: [
    { name: 'Autenticación' }, { name: 'Usuarios' }, { name: 'Categorías' }, { name: 'Catálogo' }, { name: 'Mascotas' },
    { name: 'Citas' }, { name: 'Fichas clínicas' }, { name: 'Reportes' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Usuario: {
        type: 'object',
        description: 'Nunca incluye la contraseña ni su hash.',
        properties: {
          id: { type: 'integer' },
          run: { type: 'string' },
          nombre: { type: 'string' },
          apellidos: { type: 'string' },
          correo: { type: 'string' },
          rol: { type: 'string', enum: ['Administrador', 'Recepcionista', 'Dueño de mascota'] },
          region: { type: 'string' },
          comuna: { type: 'string' },
          direccion: { type: 'string' },
          fechaNacimiento: { type: 'string', format: 'date', nullable: true },
          activo: { type: 'boolean' },
          creadoEn: { type: 'string', format: 'date-time' },
        },
        example: usuarioEjemplo,
      },
      Registro: {
        type: 'object',
        required: ['run', 'nombre', 'apellidos', 'correo', 'clave', 'region', 'comuna', 'direccion'],
        properties: {
          run: { type: 'string', description: 'Sin puntos ni guion, con dígito verificador.' },
          nombre: { type: 'string', maxLength: 50 },
          apellidos: { type: 'string', maxLength: 100 },
          correo: { type: 'string', description: 'Solo @duoc.cl, @profesor.duoc.cl o @gmail.com.' },
          clave: { type: 'string', minLength: 4, maxLength: 10 },
          fechaNacimiento: { type: 'string', format: 'date', description: 'Opcional.' },
          region: { type: 'string' },
          comuna: { type: 'string' },
          direccion: { type: 'string', maxLength: 300 },
        },
        example: {
          run: '111111111',
          nombre: 'Ana',
          apellidos: 'Pérez Soto',
          correo: 'ana@gmail.com',
          clave: 'ana123',
          region: "Región del Libertador Gral. Bernardo O'Higgins",
          comuna: 'Rancagua',
          direccion: 'Los Aromos 455',
        },
      },
      NuevoUsuario: {
        description: 'Alta hecha por el Administrador: los mismos campos del registro más el rol.',
        allOf: [
          { $ref: '#/components/schemas/Registro' },
          {
            type: 'object',
            required: ['rol'],
            properties: { rol: { type: 'string', enum: ['Administrador', 'Recepcionista', 'Dueño de mascota'] } },
          },
        ],
        example: {
          run: '111111111',
          nombre: 'Paula',
          apellidos: 'Contreras Vidal',
          correo: 'recepcion@duoc.cl',
          clave: 'recep123',
          rol: 'Recepcionista',
          region: "Región del Libertador Gral. Bernardo O'Higgins",
          comuna: 'Machalí',
          direccion: 'Los Aromos 455',
        },
      },
      Login: {
        type: 'object',
        required: ['correo', 'clave'],
        properties: { correo: { type: 'string' }, clave: { type: 'string' } },
        example: { correo: 'ana@gmail.com', clave: 'ana123' },
      },
      Sesion: {
        type: 'object',
        properties: {
          accessToken: { type: 'string' },
          tipo: { type: 'string', example: 'Bearer' },
          expiraEn: { type: 'string', example: '1h' },
        },
      },
      ModificarUsuario: {
        type: 'object',
        description: 'Solo se envían los campos que cambian. Si "clave" viene vacía se mantiene la actual. "rol" solo lo puede enviar el Administrador.',
        properties: {
          run: { type: 'string' },
          nombre: { type: 'string' },
          apellidos: { type: 'string' },
          correo: { type: 'string' },
          clave: { type: 'string', minLength: 4, maxLength: 10 },
          region: { type: 'string' },
          comuna: { type: 'string' },
          direccion: { type: 'string' },
          rol: { type: 'string', enum: ['Administrador', 'Recepcionista', 'Dueño de mascota'] },
        },
        example: { direccion: 'Av. Cachapoal 90' },
      },
      Servicio: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          codigo: { type: 'string', example: 'SV001' },
          categoriaId: { type: 'integer' },
          categoria: { type: 'string', description: 'Nombre de la categoría.' },
          nombre: { type: 'string' },
          especie: { type: 'string' },
          duracion: { type: 'string' },
          precio: { type: 'integer' },
          descuento: { type: 'integer', description: 'Porcentaje de 0 a 90.' },
          stock: { type: 'integer', description: 'Cupos disponibles.' },
          stockCritico: { type: 'integer' },
          observaciones: { type: 'string' },
          descripcion: { type: 'string' },
          imagen: { type: 'string' },
        },
        example: {
          id: 1,
          codigo: 'SV001',
          categoriaId: 1,
          categoria: 'Consultas',
          nombre: 'Consulta general',
          especie: 'Perro / Gato',
          duracion: '30 min',
          precio: 15000,
          descuento: 0,
          stock: 20,
          stockCritico: 5,
          observaciones: '',
          descripcion: 'Revisión general del estado de salud de tu mascota.',
          imagen: '/img/consulta-general.jpg',
        },
      },
      ServicioEntrada: {
        type: 'object',
        description: 'Al crear son obligatorios codigo, categoriaId, nombre, especie, duracion, precio y stock. Al modificar se envían solo los campos que cambian.',
        properties: {
          codigo: { type: 'string', description: '2 letras y 3 números.' },
          categoriaId: { type: 'integer', description: 'Id de una categoría existente.' },
          nombre: { type: 'string', maxLength: 100 },
          especie: { type: 'string' },
          duracion: { type: 'string' },
          precio: { type: 'integer', minimum: 1 },
          descuento: { type: 'integer', minimum: 0, maximum: 90 },
          stock: { type: 'integer', minimum: 0 },
          stockCritico: { type: 'integer', minimum: 0 },
          observaciones: { type: 'string', maxLength: 200 },
          descripcion: { type: 'string', maxLength: 500 },
          imagen: { type: 'string' },
        },
        example: {
          codigo: 'PE001',
          categoriaId: 6,
          nombre: 'Baño y corte',
          especie: 'Perro',
          duracion: '60 min',
          precio: 18000,
          stock: 8,
          stockCritico: 2,
        },
      },
      Cita: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          numero: { type: 'string', example: 'SOL-00001' },
          usuarioId: { type: 'integer', description: 'Dueño que pidió la cita.' },
          mascotaId: { type: 'integer' },
          motivo: { type: 'string' },
          estado: { type: 'string', enum: ['Pendiente', 'Confirmada', 'Reprogramada', 'Cancelada', 'Atendida'] },
          nombre: { type: 'string' },
          apellidos: { type: 'string' },
          correo: { type: 'string' },
          telefono: { type: 'string' },
          mascota: { type: 'string', description: 'Nombre de la mascota al pedir la cita.' },
          especie: { type: 'string' },
          fecha: { type: 'string', format: 'date' },
          hora: { type: 'string', example: '10:00' },
          comentario: { type: 'string' },
          total: { type: 'integer' },
          propuesta: {
            type: 'object',
            nullable: true,
            properties: { fecha: { type: 'string', format: 'date' }, hora: { type: 'string' } },
          },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                servicioId: { type: 'integer' },
                nombre: { type: 'string' },
                precioUnitario: { type: 'integer' },
                cantidad: { type: 'integer' },
              },
            },
          },
          fechaCreacion: { type: 'string', format: 'date-time' },
        },
      },
      NuevaCita: {
        type: 'object',
        description: 'El precio y el total los calcula el servidor con el catálogo. La mascota debe ser del usuario del token.',
        required: ['nombre', 'apellidos', 'correo', 'telefono', 'mascotaId', 'motivo', 'fecha', 'hora', 'items'],
        properties: {
          nombre: { type: 'string' },
          apellidos: { type: 'string' },
          correo: { type: 'string' },
          telefono: { type: 'string', description: '9 dígitos, empieza con 9.' },
          mascotaId: { type: 'integer', description: 'Una de las mascotas del dueño.' },
          motivo: { type: 'string', maxLength: 200 },
          fecha: { type: 'string', format: 'date', description: 'Desde mañana, de lunes a sábado.' },
          hora: { type: 'string', description: 'De 09:00 a 12:30 y de 15:00 a 18:30, cada 30 minutos.' },
          comentario: { type: 'string', maxLength: 500 },
          items: {
            type: 'array',
            items: {
              type: 'object',
              required: ['servicioId', 'cantidad'],
              properties: {
                servicioId: { type: 'integer' },
                cantidad: { type: 'integer', minimum: 1 },
                fueraDeHorario: { type: 'boolean', description: 'Solo para la consulta de urgencia (recargo de $10.000).' },
              },
            },
          },
        },
        example: {
          nombre: 'Ana',
          apellidos: 'Pérez Soto',
          correo: 'ana@gmail.com',
          telefono: '912345678',
          mascotaId: 1,
          motivo: 'Vacuna anual',
          fecha: '2026-12-21',
          hora: '10:00',
          comentario: 'Viene por su vacuna anual.',
          items: [{ servicioId: 4, cantidad: 1 }],
        },
      },
      Categoria: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          nombre: { type: 'string' },
          descripcion: { type: 'string' },
          totalServicios: { type: 'integer' },
        },
        example: { id: 2, nombre: 'Vacunación', descripcion: 'Vacunas obligatorias y refuerzos anuales.', totalServicios: 6 },
      },
      CategoriaEntrada: {
        type: 'object',
        required: ['nombre'],
        properties: { nombre: { type: 'string', maxLength: 50 }, descripcion: { type: 'string', maxLength: 200 } },
        example: { nombre: 'Peluquería', descripcion: 'Baño, corte y peinado.' },
      },
      Mascota: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          usuarioId: { type: 'integer', description: 'Dueño de la mascota.' },
          dueno: { type: 'string' },
          nombre: { type: 'string' },
          especie: { type: 'string', enum: ['Perro', 'Gato', 'Conejo', 'Ave', 'Otro'] },
          raza: { type: 'string' },
          sexo: { type: 'string', enum: ['Macho', 'Hembra'] },
          fechaNacimiento: { type: 'string', format: 'date', nullable: true },
          peso: { type: 'number', nullable: true, description: 'Kg.' },
          observaciones: { type: 'string' },
          creadoEn: { type: 'string', format: 'date-time' },
        },
        example: {
          id: 1, usuarioId: 2, dueno: 'Ana Pérez Soto', nombre: 'Luna', especie: 'Perro', raza: 'Mestiza',
          sexo: 'Hembra', fechaNacimiento: '2021-03-10', peso: 12.5, observaciones: '', creadoEn: '2026-12-11T12:00:00.000Z',
        },
      },
      MascotaEntrada: {
        type: 'object',
        description: 'Al crear son obligatorios nombre, especie y sexo. El personal debe indicar usuarioId (el dueño); el dueño registra a su nombre. Al modificar se envían solo los campos que cambian.',
        properties: {
          usuarioId: { type: 'integer', description: 'Solo el personal.' },
          nombre: { type: 'string', maxLength: 50 },
          especie: { type: 'string', enum: ['Perro', 'Gato', 'Conejo', 'Ave', 'Otro'] },
          raza: { type: 'string', maxLength: 50 },
          sexo: { type: 'string', enum: ['Macho', 'Hembra'] },
          fechaNacimiento: { type: 'string', format: 'date' },
          peso: { type: 'number', minimum: 0.01 },
          observaciones: { type: 'string', maxLength: 300 },
        },
        example: { nombre: 'Luna', especie: 'Perro', sexo: 'Hembra', raza: 'Mestiza', peso: 12.5, fechaNacimiento: '2021-03-10' },
      },
      Atencion: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          citaId: { type: 'integer', nullable: true },
          fecha: { type: 'string', format: 'date' },
          motivo: { type: 'string' },
          diagnostico: { type: 'string' },
          tratamiento: { type: 'string' },
          medicamentos: { type: 'string' },
          peso: { type: 'number', nullable: true },
          proximoControl: { type: 'string', format: 'date', nullable: true },
          registradoPor: { type: 'string' },
        },
      },
      Vacuna: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          mascotaId: { type: 'integer' },
          atencionId: { type: 'integer', nullable: true },
          nombre: { type: 'string' },
          fechaAplicacion: { type: 'string', format: 'date' },
          fechaVencimiento: { type: 'string', format: 'date' },
          diasParaVencer: { type: 'integer', description: 'Negativo si ya venció.' },
          mascota: { type: 'string', description: 'Solo en los avisos.' },
          dueno: { type: 'string', description: 'Solo en los avisos.' },
        },
      },
      AtencionEntrada: {
        type: 'object',
        description: 'Si viene citaId, la cita debe ser de esta mascota y estar Confirmada; queda Atendida. Las vacunas se registran con la fecha de la atención.',
        required: ['motivo', 'diagnostico'],
        properties: {
          citaId: { type: 'integer' },
          fecha: { type: 'string', format: 'date', description: 'Por defecto hoy; no puede ser futura.' },
          motivo: { type: 'string', maxLength: 200 },
          diagnostico: { type: 'string', maxLength: 500 },
          tratamiento: { type: 'string', maxLength: 500 },
          medicamentos: { type: 'string', maxLength: 300 },
          peso: { type: 'number' },
          proximoControl: { type: 'string', format: 'date', description: 'Posterior a la atención.' },
          vacunas: {
            type: 'array',
            items: {
              type: 'object',
              required: ['nombre', 'fechaVencimiento'],
              properties: { nombre: { type: 'string' }, fechaVencimiento: { type: 'string', format: 'date' } },
            },
          },
        },
        example: {
          citaId: 1, motivo: 'Control anual', diagnostico: 'Buen estado general', tratamiento: 'Dieta balanceada',
          medicamentos: 'Drontal Plus 1 comp.', peso: 13.1, proximoControl: '2027-06-10',
          vacunas: [{ nombre: 'Nobivac Rabies', fechaVencimiento: '2027-12-10' }],
        },
      },
      Historial: {
        type: 'object',
        properties: {
          mascota: { $ref: '#/components/schemas/Mascota' },
          atenciones: { type: 'array', items: { $ref: '#/components/schemas/Atencion' } },
          vacunas: { type: 'array', items: { $ref: '#/components/schemas/Vacuna' } },
        },
      },
      ReporteAtenciones: {
        type: 'object',
        properties: {
          desde: { type: 'string', format: 'date' },
          hasta: { type: 'string', format: 'date' },
          totalAtenciones: { type: 'integer' },
          atencionesPorDia: { type: 'array', items: { type: 'object', properties: { fecha: { type: 'string' }, total: { type: 'integer' } } } },
          citasPorEstado: { type: 'array', items: { type: 'object', properties: { estado: { type: 'string' }, total: { type: 'integer' } } } },
          pacientesNuevos: { type: 'object', properties: { total: { type: 'integer' }, mascotas: { type: 'array', items: { type: 'object' } } } },
          serviciosMasSolicitados: { type: 'array', items: { type: 'object', properties: { servicioId: { type: 'integer' }, nombre: { type: 'string' }, cantidad: { type: 'integer' } } } },
        },
      },
      Criticos: {
        type: 'object',
        properties: {
          servicios: { type: 'array', items: { $ref: '#/components/schemas/Servicio' }, description: 'Cupos en o bajo su mínimo crítico.' },
          agenda: {
            type: 'array',
            description: 'Próximos 7 días de atención.',
            items: {
              type: 'object',
              properties: {
                fecha: { type: 'string', format: 'date' },
                horariosLibres: { type: 'integer' },
                horariosTotales: { type: 'integer' },
                critico: { type: 'boolean' },
              },
            },
          },
          umbralHorariosLibres: { type: 'integer' },
        },
      },
      Error: {
        type: 'object',
        properties: {
          error: { type: 'string' },
          detalles: { type: 'object', description: 'Un mensaje por cada campo inválido (solo en 400).' },
        },
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Autenticación'],
        summary: 'Registrar un usuario',
        description: 'Crea la cuenta con el rol "Dueño de mascota". El rol lo asigna el servidor.',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Registro' } } } },
        responses: {
          201: usuarioOk('Usuario creado'),
          400: error('Datos inválidos', { correo: 'Usa un correo @duoc.cl, @profesor.duoc.cl o @gmail.com.' }),
          409: error('Ya existe una cuenta con ese correo'),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Autenticación'],
        summary: 'Iniciar sesión',
        description: 'Comprueba el hash de la contraseña y entrega un JWT con vigencia.',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Login' } } } },
        responses: {
          200: { description: 'Sesión iniciada', content: { 'application/json': { schema: { $ref: '#/components/schemas/Sesion' } } } },
          400: error('Correo o contraseña con formato inválido', null, 'Correo o contraseña con formato inválido'),
          401: error('Credenciales incorrectas (mismo mensaje si el correo no existe)', null, 'Credenciales incorrectas'),
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Autenticación'],
        summary: 'Datos del usuario autenticado',
        security: conToken,
        responses: { 200: usuarioOk('Perfil del usuario del token'), 401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido') },
      },
    },
    '/usuarios': {
      get: {
        tags: ['Usuarios'],
        summary: 'Listar usuarios (solo Administrador)',
        security: conToken,
        responses: {
          200: {
            description: 'Lista de usuarios',
            content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Usuario' } } } },
          },
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
          403: error('Rol insuficiente', null, 'No tienes permiso para esta acción'),
        },
      },
      post: {
        tags: ['Usuarios'],
        summary: 'Crear un usuario con su rol (solo Administrador)',
        security: conToken,
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/NuevoUsuario' } } } },
        responses: {
          201: usuarioOk('Usuario creado'),
          400: error('Datos inválidos', { correo: 'Usa un correo @duoc.cl, @profesor.duoc.cl o @gmail.com.' }),
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
          403: error('Rol insuficiente', null, 'No tienes permiso para esta acción'),
          409: error('Ya existe una cuenta con ese correo'),
        },
      },
    },
    '/usuarios/{id}': {
      get: {
        tags: ['Usuarios'],
        summary: 'Ver un usuario (Administrador o el dueño de la cuenta)',
        security: conToken,
        parameters: [parametroId],
        responses: {
          200: usuarioOk('Usuario'),
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
          403: error('La cuenta es de otra persona', null, 'No tienes permiso para ver este usuario'),
          404: error('Usuario no encontrado'),
        },
      },
      put: {
        tags: ['Usuarios'],
        summary: 'Modificar un usuario (Administrador o el dueño de la cuenta)',
        security: conToken,
        parameters: [parametroId],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ModificarUsuario' } } } },
        responses: {
          200: usuarioOk('Usuario modificado'),
          400: error('Datos inválidos', { correo: 'Usa un correo @duoc.cl, @profesor.duoc.cl o @gmail.com.' }),
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
          403: error('La cuenta es de otra persona o se intentó cambiar el rol sin ser Administrador', null, 'Solo el Administrador puede cambiar el rol'),
          404: error('Usuario no encontrado'),
          409: error('Ya existe una cuenta con ese correo'),
        },
      },
      delete: {
        tags: ['Usuarios'],
        summary: 'Desactivar un usuario (solo Administrador)',
        description: 'No borra el registro: lo deja inactivo y ya no puede iniciar sesión.',
        security: conToken,
        parameters: [parametroId],
        responses: {
          204: { description: 'Usuario desactivado' },
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
          403: error('Rol insuficiente', null, 'No tienes permiso para esta acción'),
          404: error('Usuario no encontrado'),
          409: error('No puedes desactivar tu propia cuenta'),
        },
      },
    },
    '/servicios': {
      get: {
        tags: ['Catálogo'],
        summary: 'Listar el catálogo de servicios (público)',
        parameters: [consulta('categoriaId', 'Filtra los servicios de una categoría.')],
        responses: {
          200: {
            description: 'Lista de servicios',
            content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Servicio' } } } },
          },
        },
      },
      post: {
        tags: ['Catálogo'],
        summary: 'Crear un servicio (solo Administrador)',
        security: conToken,
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ServicioEntrada' } } } },
        responses: {
          201: servicioOk('Servicio creado'),
          400: error('Datos inválidos', { codigo: 'El código debe tener 2 letras y 3 números (ej. SV006).' }),
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
          403: error('Rol insuficiente', null, 'No tienes permiso para esta acción'),
          409: error('Ya existe un servicio con ese código'),
        },
      },
    },
    '/servicios/{id}': {
      get: {
        tags: ['Catálogo'],
        summary: 'Ver un servicio (público)',
        parameters: [parametroId],
        responses: { 200: servicioOk('Servicio'), 404: error('Servicio no encontrado') },
      },
      put: {
        tags: ['Catálogo'],
        summary: 'Modificar un servicio (solo Administrador)',
        security: conToken,
        parameters: [parametroId],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ServicioEntrada' } } } },
        responses: {
          200: servicioOk('Servicio modificado'),
          400: error('Datos inválidos', { codigo: 'El código debe tener 2 letras y 3 números (ej. SV006).' }),
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
          403: error('Rol insuficiente', null, 'No tienes permiso para esta acción'),
          404: error('Servicio no encontrado'),
          409: error('Ya existe un servicio con ese código'),
        },
      },
      delete: {
        tags: ['Catálogo'],
        summary: 'Eliminar un servicio (solo Administrador)',
        security: conToken,
        parameters: [parametroId],
        responses: {
          204: { description: 'Servicio eliminado' },
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
          403: error('Rol insuficiente', null, 'No tienes permiso para esta acción'),
          404: error('Servicio no encontrado'),
          409: error('El servicio ya está en citas y no se puede eliminar', null, 'No se puede eliminar: el servicio ya está en citas. Puedes dejarlo sin cupos.'),
        },
      },
    },
    '/citas': {
      get: {
        tags: ['Citas'],
        summary: 'Listar citas (el dueño ve solo las suyas; el personal ve todas)',
        description: 'El personal puede filtrar por usuario (historial de un usuario), por fecha (agenda del día) y por estado. Al dueño se le aplica siempre su propio usuario.',
        security: conToken,
        parameters: [
          consulta('usuarioId', 'Historial de un usuario (solo personal).'),
          consulta('fecha', 'Agenda de un día.', { type: 'string', format: 'date' }),
          consulta('estado', 'Estado de la cita.', { type: 'string', enum: ['Pendiente', 'Confirmada', 'Reprogramada', 'Cancelada', 'Atendida'] }),
        ],
        responses: {
          200: {
            description: 'Lista de citas',
            content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Cita' } } } },
          },
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
        },
      },
      post: {
        tags: ['Citas'],
        summary: 'Solicitar una cita (usuario con sesión)',
        description: 'La cita queda "Pendiente" a nombre del usuario del token y descuenta cupos del catálogo.',
        security: conToken,
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/NuevaCita' } } } },
        responses: {
          201: citaOk('Cita creada'),
          400: error('Datos inválidos', { fecha: 'La cita debe ser desde mañana en adelante.' }),
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
          403: error('La mascota es de otro dueño', null, 'Solo puedes pedir citas para tus mascotas'),
          409: error('No quedan cupos suficientes para un servicio', null, 'No quedan cupos suficientes para "Consulta general".'),
        },
      },
    },
    '/citas/disponibilidad': {
      get: {
        tags: ['Citas'],
        summary: 'Horarios de un día y si están disponibles (usuario con sesión)',
        description: 'Un horario no está disponible si ya tiene una cita confirmada.',
        security: conToken,
        parameters: [{ name: 'fecha', in: 'query', required: true, schema: { type: 'string', format: 'date' } }],
        responses: {
          200: {
            description: 'Horarios del día',
            content: { 'application/json': { schema: { type: 'array', items: { type: 'object', properties: { hora: { type: 'string' }, disponible: { type: 'boolean' } } } },
              example: [{ hora: '09:00', disponible: true }, { hora: '09:30', disponible: false }] } },
          },
          400: error('La fecha debe tener formato AAAA-MM-DD'),
          401: sinToken,
        },
      },
    },
    '/citas/{id}': {
      get: {
        tags: ['Citas'],
        summary: 'Ver el detalle de una cita (personal o el dueño de la cita)',
        security: conToken,
        parameters: [parametroId],
        responses: {
          200: citaOk('Cita'),
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
          403: error('La cita es de otra persona', null, 'No tienes permiso para ver esta cita'),
          404: error('Cita no encontrada'),
        },
      },
      delete: {
        tags: ['Citas'],
        summary: 'Eliminar una cita (solo Administrador)',
        description: 'Si la cita no estaba cancelada, devuelve sus cupos al catálogo.',
        security: conToken,
        parameters: [parametroId],
        responses: {
          204: { description: 'Cita eliminada' },
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
          403: error('Rol insuficiente', null, 'No tienes permiso para esta acción'),
          404: error('Cita no encontrada'),
          409: error('La cita ya fue atendida', null, 'No se puede eliminar una cita atendida'),
        },
      },
    },
    '/citas/{id}/estado': {
      patch: {
        tags: ['Citas'],
        summary: 'Cambiar el estado de una cita',
        description:
          'El personal puede confirmar o cancelar. El dueño solo puede cancelar su propia cita. ' +
          'REGLA DE NEGOCIO: no se confirma una cita en un horario que ya tiene otra cita confirmada (409). ' +
          'Al cancelar se devuelven los cupos.',
        security: conToken,
        parameters: [parametroId],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { type: 'object', required: ['estado'], properties: { estado: { type: 'string', enum: ['Confirmada', 'Cancelada'] } } },
              example: { estado: 'Confirmada' },
            },
          },
        },
        responses: {
          200: citaOk('Estado cambiado'),
          400: error('Estado no válido', { estado: 'El estado debe ser Confirmada o Cancelada.' }),
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
          403: error('La cita es de otra persona, o el dueño intentó confirmar', null, 'Solo la recepción puede confirmar citas'),
          404: error('Cita no encontrada'),
          409: error('Horario ya ocupado, o la cita ya está en ese estado o cancelada', null, 'Ese horario ya tiene una cita confirmada. Propón otro horario.'),
        },
      },
    },
    '/citas/{id}/propuesta': {
      patch: {
        tags: ['Citas'],
        summary: 'Proponer otro horario (Administrador o Recepcionista)',
        description: 'La cita queda "Reprogramada" hasta que el dueño acepte. El horario propuesto no puede estar ocupado (409).',
        security: conToken,
        parameters: [parametroId],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { type: 'object', required: ['fecha', 'hora'], properties: { fecha: { type: 'string', format: 'date' }, hora: { type: 'string' } } },
              example: { fecha: '2026-12-01', hora: '10:30' },
            },
          },
        },
        responses: {
          200: citaOk('Horario propuesto'),
          400: error('Fecha u hora inválida', { hora: 'Selecciona un horario.' }),
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
          403: error('Rol insuficiente', null, 'No tienes permiso para esta acción'),
          404: error('Cita no encontrada'),
          409: error('Horario ya ocupado o cita cancelada', null, 'Ese horario ya tiene una cita confirmada. Propón otro horario.'),
        },
      },
    },
    '/citas/{id}/aceptar-propuesta': {
      post: {
        tags: ['Citas'],
        summary: 'Aceptar el horario propuesto (dueño de la cita)',
        description: 'La cita pasa al horario propuesto y queda "Confirmada", si ese horario sigue libre.',
        security: conToken,
        parameters: [parametroId],
        responses: {
          200: citaOk('Cita confirmada en el horario nuevo'),
          401: error('Token ausente, inválido o vencido', null, 'Token inválido o vencido'),
          403: error('La cita es de otra persona', null, 'No tienes permiso para ver esta cita'),
          404: error('Cita no encontrada'),
          409: error('La cita no tiene propuesta o el horario ya está ocupado', null, 'La cita no tiene un horario propuesto'),
        },
      },
    },
    '/categorias': {
      get: {
        tags: ['Categorías'],
        summary: 'Listar categorías (público)',
        responses: { 200: lista('Categorías con su cantidad de servicios', 'Categoria') },
      },
      post: {
        tags: ['Categorías'],
        summary: 'Crear una categoría (solo Administrador)',
        security: conToken,
        requestBody: cuerpo('CategoriaEntrada'),
        responses: {
          201: ok('Categoría creada', 'Categoria'),
          400: error('Datos inválidos', { nombre: 'El nombre es obligatorio (máximo 50 caracteres).' }),
          401: sinToken,
          403: sinPermiso,
          409: error('Ya existe una categoría con ese nombre'),
        },
      },
    },
    '/categorias/{id}': {
      get: {
        tags: ['Categorías'],
        summary: 'Ver una categoría (público)',
        parameters: [parametroId],
        responses: { 200: ok('Categoría', 'Categoria'), 404: error('Categoría no encontrada') },
      },
      put: {
        tags: ['Categorías'],
        summary: 'Modificar una categoría (solo Administrador)',
        security: conToken,
        parameters: [parametroId],
        requestBody: cuerpo('CategoriaEntrada'),
        responses: {
          200: ok('Categoría modificada', 'Categoria'),
          400: error('Datos inválidos', { nombre: 'El nombre es obligatorio (máximo 50 caracteres).' }),
          401: sinToken,
          403: sinPermiso,
          404: error('Categoría no encontrada'),
          409: error('Ya existe una categoría con ese nombre'),
        },
      },
      delete: {
        tags: ['Categorías'],
        summary: 'Eliminar una categoría sin servicios (solo Administrador)',
        security: conToken,
        parameters: [parametroId],
        responses: {
          204: { description: 'Categoría eliminada' },
          401: sinToken,
          403: sinPermiso,
          404: error('Categoría no encontrada'),
          409: error('La categoría tiene servicios', null, 'No se puede eliminar: la categoría tiene servicios. Muévelos a otra categoría primero.'),
        },
      },
    },
    '/mascotas': {
      get: {
        tags: ['Mascotas'],
        summary: 'Listar mascotas (el dueño ve las suyas; el personal ve todas)',
        security: conToken,
        parameters: [consulta('usuarioId', 'Mascotas de un dueño (solo personal).')],
        responses: { 200: lista('Mascotas', 'Mascota'), 401: sinToken },
      },
      post: {
        tags: ['Mascotas'],
        summary: 'Registrar una mascota (ficha del paciente)',
        description: 'El dueño la registra a su nombre. El personal indica el dueño con usuarioId.',
        security: conToken,
        requestBody: cuerpo('MascotaEntrada'),
        responses: {
          201: ok('Mascota registrada', 'Mascota'),
          400: error('Datos inválidos', { especie: 'Selecciona la especie.' }),
          401: sinToken,
        },
      },
    },
    '/mascotas/{id}': {
      get: {
        tags: ['Mascotas'],
        summary: 'Ver una mascota (su dueño o el personal)',
        security: conToken,
        parameters: [parametroId],
        responses: {
          200: ok('Mascota', 'Mascota'),
          401: sinToken,
          403: error('La mascota es de otro dueño', null, 'No tienes permiso para ver esta mascota'),
          404: error('Mascota no encontrada'),
        },
      },
      put: {
        tags: ['Mascotas'],
        summary: 'Editar una mascota (su dueño o el personal)',
        security: conToken,
        parameters: [parametroId],
        requestBody: cuerpo('MascotaEntrada'),
        responses: {
          200: ok('Mascota modificada', 'Mascota'),
          400: error('Datos inválidos', { peso: 'El peso debe ser un número mayor a 0 (en kg).' }),
          401: sinToken,
          403: error('La mascota es de otro dueño', null, 'No tienes permiso para ver esta mascota'),
          404: error('Mascota no encontrada'),
        },
      },
      delete: {
        tags: ['Mascotas'],
        summary: 'Eliminar una mascota sin historial (su dueño o el personal)',
        security: conToken,
        parameters: [parametroId],
        responses: {
          204: { description: 'Mascota eliminada' },
          401: sinToken,
          403: error('La mascota es de otro dueño', null, 'No tienes permiso para ver esta mascota'),
          404: error('Mascota no encontrada'),
          409: error('La mascota tiene historial', null, 'No se puede eliminar: la mascota tiene citas o historial clínico.'),
        },
      },
    },
    '/mascotas/{id}/historial': {
      get: {
        tags: ['Fichas clínicas'],
        summary: 'Historial clínico y de vacunación (su dueño o el personal)',
        security: conToken,
        parameters: [parametroId],
        responses: {
          200: ok('Ficha con atenciones y vacunas', 'Historial'),
          401: sinToken,
          403: error('La mascota es de otro dueño', null, 'No tienes permiso para ver esta mascota'),
          404: error('Mascota no encontrada'),
        },
      },
    },
    '/mascotas/{id}/atenciones': {
      post: {
        tags: ['Fichas clínicas'],
        summary: 'Registrar una atención con diagnóstico, tratamiento, medicamentos, vacunas y próximo control (personal)',
        security: conToken,
        parameters: [parametroId],
        requestBody: cuerpo('AtencionEntrada'),
        responses: {
          201: ok('Atención registrada; devuelve el historial actualizado', 'Historial'),
          400: error('Datos inválidos', { diagnostico: 'El diagnóstico es obligatorio (máximo 500 caracteres).' }),
          401: sinToken,
          403: sinPermiso,
          404: error('Mascota no encontrada'),
          409: error('La cita no está confirmada o ya tiene atención', null, 'Solo se registra la atención de una cita confirmada'),
        },
      },
    },
    '/vacunas/avisos': {
      get: {
        tags: ['Fichas clínicas'],
        summary: 'Vacunas por vencer (el dueño ve las de sus mascotas; el personal, todas)',
        description: 'Última vacuna de cada tipo por mascota que vence dentro de "dias" días o que ya venció.',
        security: conToken,
        parameters: [consulta('dias', 'Días de anticipación (por defecto 30).', { type: 'integer', minimum: 0, maximum: 365 })],
        responses: { 200: lista('Avisos', 'Vacuna'), 400: error('dias debe ser un entero entre 0 y 365'), 401: sinToken },
      },
    },
    '/reportes/atenciones': {
      get: {
        tags: ['Reportes'],
        summary: 'Reporte de atenciones por período y pacientes nuevos (personal)',
        description: 'Sin fechas usa desde el día 1 del mes actual hasta hoy.',
        security: conToken,
        parameters: [
          consulta('desde', 'Inicio del período.', { type: 'string', format: 'date' }),
          consulta('hasta', 'Fin del período.', { type: 'string', format: 'date' }),
        ],
        responses: {
          200: ok('Reporte', 'ReporteAtenciones'),
          400: error('La fecha "desde" no puede ser posterior a "hasta"'),
          401: sinToken,
          403: sinPermiso,
        },
      },
    },
    '/reportes/criticos': {
      get: {
        tags: ['Reportes'],
        summary: 'Ítems críticos de disponibilidad: servicios con pocos cupos y días con la agenda casi llena (personal)',
        security: conToken,
        responses: { 200: ok('Ítems críticos', 'Criticos'), 401: sinToken, 403: sinPermiso },
      },
    },
  },
};
