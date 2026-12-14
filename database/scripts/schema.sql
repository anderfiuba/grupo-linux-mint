
CREATE TABLE IF NOT EXISTS laboratorios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    edificio VARCHAR(100) NOT NULL,
    aula INTEGER NOT NULL,
    capacidad INTEGER NOT NULL CHECK (capacidad > 0),
    horario_apertura TIME NOT NULL,
    horario_cierre TIME NOT NULL,
    CHECK (horario_cierre > horario_apertura)
);

CREATE TABLE IF NOT EXISTS equipamientos (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    marca VARCHAR(100),
    estado VARCHAR(30) NOT NULL,
    laboratorio_id INTEGER NOT NULL,
    FOREIGN KEY (laboratorio_id)
        REFERENCES laboratorios(id)
);

CREATE TABLE IF NOT EXISTS reservas (
    id SERIAL PRIMARY KEY,
    nombre_solicitante VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    fecha DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    estado VARCHAR(30) NOT NULL,
    equipamiento_id INTEGER NOT NULL,
    FOREIGN KEY (equipamiento_id)
        REFERENCES equipamientos(id),
    CHECK (hora_fin > hora_inicio)
);

CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    usuario VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(100) NOT NULL
);
