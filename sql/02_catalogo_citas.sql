-- Veterinaria San Marcos: categorías, catálogo de servicios, mascotas y citas.

-- Categorías del catálogo (Consultas, Vacunación, Cirugía, etc.).
CREATE TABLE IF NOT EXISTS categorias (
  id          SERIAL PRIMARY KEY,
  nombre      VARCHAR(50)  NOT NULL UNIQUE,
  descripcion VARCHAR(200) NOT NULL DEFAULT ''
);

-- Catálogo: servicios veterinarios. "stock" son los cupos disponibles.
CREATE TABLE IF NOT EXISTS servicios (
  id            SERIAL PRIMARY KEY,
  codigo        VARCHAR(5)   NOT NULL UNIQUE,
  categoria_id  INTEGER      NOT NULL REFERENCES categorias (id),
  nombre        VARCHAR(100) NOT NULL,
  especie       VARCHAR(50)  NOT NULL,
  duracion      VARCHAR(20)  NOT NULL,
  precio        INTEGER      NOT NULL CHECK (precio > 0),
  descuento     INTEGER      NOT NULL DEFAULT 0 CHECK (descuento BETWEEN 0 AND 90),
  stock         INTEGER      NOT NULL CHECK (stock >= 0),
  stock_critico INTEGER      NOT NULL DEFAULT 0 CHECK (stock_critico >= 0),
  observaciones VARCHAR(200) NOT NULL DEFAULT '',
  descripcion   VARCHAR(500) NOT NULL DEFAULT '',
  imagen        VARCHAR(200) NOT NULL DEFAULT ''
);

-- Bases creadas en la EP3: la categoría era un texto dentro de servicios.
-- Se pasa a la tabla categorias y el servicio queda con categoria_id.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_name = 'servicios' AND column_name = 'categoria') THEN
    INSERT INTO categorias (nombre)
      SELECT categoria FROM servicios GROUP BY categoria ORDER BY MIN(id)
    ON CONFLICT (nombre) DO NOTHING;
    ALTER TABLE servicios ADD COLUMN IF NOT EXISTS categoria_id INTEGER REFERENCES categorias (id);
    UPDATE servicios s SET categoria_id = c.id FROM categorias c WHERE c.nombre = s.categoria;
    ALTER TABLE servicios ALTER COLUMN categoria_id SET NOT NULL;
    ALTER TABLE servicios DROP COLUMN categoria;
  END IF;
END $$;

-- Mascotas (pacientes): cada una pertenece a un dueño. Es la ficha del paciente.
CREATE TABLE IF NOT EXISTS mascotas (
  id               SERIAL PRIMARY KEY,
  usuario_id       INTEGER      NOT NULL REFERENCES usuarios (id),
  nombre           VARCHAR(50)  NOT NULL,
  especie          VARCHAR(20)  NOT NULL CHECK (especie IN ('Perro', 'Gato', 'Conejo', 'Ave', 'Otro')),
  raza             VARCHAR(50)  NOT NULL DEFAULT '',
  sexo             VARCHAR(10)  NOT NULL CHECK (sexo IN ('Macho', 'Hembra')),
  fecha_nacimiento DATE,
  peso             NUMERIC(5, 2) CHECK (peso > 0),
  observaciones    VARCHAR(300) NOT NULL DEFAULT '',
  creado_en        TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- Solicitud (flujo principal): la cita que pide un dueño para una de sus mascotas.
-- "mascota" y "especie" guardan el nombre al momento de la cita.
CREATE TABLE IF NOT EXISTS citas (
  id              SERIAL PRIMARY KEY,
  usuario_id      INTEGER      NOT NULL REFERENCES usuarios (id),
  mascota_id      INTEGER      REFERENCES mascotas (id),
  estado          VARCHAR(20)  NOT NULL DEFAULT 'Pendiente',
  nombre          VARCHAR(50)  NOT NULL,
  apellidos       VARCHAR(100) NOT NULL,
  correo          VARCHAR(100) NOT NULL,
  telefono        VARCHAR(9)   NOT NULL,
  mascota         VARCHAR(50)  NOT NULL,
  especie         VARCHAR(20)  NOT NULL,
  motivo          VARCHAR(200) NOT NULL DEFAULT '',
  fecha           DATE         NOT NULL,
  hora            VARCHAR(5)   NOT NULL,
  comentario      VARCHAR(500) NOT NULL DEFAULT '',
  total           INTEGER      NOT NULL CHECK (total >= 0),
  propuesta_fecha DATE,
  propuesta_hora  VARCHAR(5),
  creado_en       TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- Bases creadas en la EP3: columnas nuevas y el estado "Atendida".
ALTER TABLE citas ADD COLUMN IF NOT EXISTS mascota_id INTEGER REFERENCES mascotas (id);
ALTER TABLE citas ADD COLUMN IF NOT EXISTS motivo VARCHAR(200) NOT NULL DEFAULT '';
ALTER TABLE citas DROP CONSTRAINT IF EXISTS citas_estado_check;
ALTER TABLE citas ADD CONSTRAINT citas_estado_check
  CHECK (estado IN ('Pendiente', 'Confirmada', 'Reprogramada', 'Cancelada', 'Atendida'));

-- Servicios pedidos en cada cita. El precio se copia para que la cita no cambie
-- si después se modifica el catálogo.
CREATE TABLE IF NOT EXISTS cita_items (
  id              SERIAL PRIMARY KEY,
  cita_id         INTEGER      NOT NULL REFERENCES citas (id) ON DELETE CASCADE,
  servicio_id     INTEGER      NOT NULL REFERENCES servicios (id),
  nombre          VARCHAR(130) NOT NULL,
  precio_unitario INTEGER      NOT NULL CHECK (precio_unitario >= 0),
  cantidad        INTEGER      NOT NULL CHECK (cantidad > 0)
);

-- Regla de negocio también en la base: no pueden existir dos citas confirmadas
-- en la misma fecha y hora.
CREATE UNIQUE INDEX IF NOT EXISTS citas_horario_confirmado ON citas (fecha, hora) WHERE estado = 'Confirmada';
