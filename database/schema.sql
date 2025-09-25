CREATE TABLE usuarios (
    nomina VARCHAR(10) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(100) UNIQUE NOT NULL,
    contraseña VARCHAR(255) NOT NULL,
    rol VARCHAR(20) DEFAULT 'usuario',
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE incidencias (
    id SERIAL PRIMARY KEY,
    usuario_nomina VARCHAR(10) REFERENCES usuarios(nomina),
    descripcion TEXT NOT NULL,
    prioridad VARCHAR(20) DEFAULT 'bajo',
    estatus VARCHAR(20) DEFAULT 'pendiente',
    fecha_inicio TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_fin TIMESTAMP,
    calificacion INTEGER CHECK (calificacion >= 1 AND calificacion <= 5),
    comentario_servicio TEXT,
    FOREIGN KEY (usuario_nomina) REFERENCES usuarios(nomina)
);