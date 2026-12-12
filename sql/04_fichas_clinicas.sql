-- Veterinaria San Marcos: historial clínico de cada mascota.

-- Registro clínico de una consulta: lo registra el personal (Administrador o Recepcionista).
-- Si viene de una cita, cita_id la enlaza y la cita queda "Atendida".
CREATE TABLE IF NOT EXISTS atenciones (
  id              SERIAL PRIMARY KEY,
  mascota_id      INTEGER       NOT NULL REFERENCES mascotas (id),
  cita_id         INTEGER       UNIQUE REFERENCES citas (id),
  registrado_por  INTEGER       NOT NULL REFERENCES usuarios (id),
  fecha           DATE          NOT NULL DEFAULT CURRENT_DATE,
  motivo          VARCHAR(200)  NOT NULL,
  diagnostico     VARCHAR(500)  NOT NULL,
  tratamiento     VARCHAR(500)  NOT NULL DEFAULT '',
  medicamentos    VARCHAR(300)  NOT NULL DEFAULT '',
  peso            NUMERIC(5, 2) CHECK (peso > 0),
  proximo_control DATE,
  creado_en       TIMESTAMP     NOT NULL DEFAULT NOW()
);

-- Vacunas aplicadas, con su fecha de vencimiento para los avisos.
CREATE TABLE IF NOT EXISTS vacunas (
  id                SERIAL PRIMARY KEY,
  mascota_id        INTEGER      NOT NULL REFERENCES mascotas (id),
  atencion_id       INTEGER      REFERENCES atenciones (id) ON DELETE SET NULL,
  nombre            VARCHAR(100) NOT NULL,
  fecha_aplicacion  DATE         NOT NULL,
  fecha_vencimiento DATE         NOT NULL CHECK (fecha_vencimiento > fecha_aplicacion)
);
