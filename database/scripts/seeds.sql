BEGIN;

INSERT INTO laboratorios (nombre, edificio, aula, capacidad, horario_apertura, horario_cierre)
SELECT v.nombre, v.edificio, v.aula, v.capacidad, v.apertura::time, v.cierre::time
FROM (VALUES
  ('Laboratorio de Informática A', 'Pabellón 1', 101, 30, '08:00', '22:00'),
  ('Laboratorio de Informática B', 'Pabellón 1', 102, 25, '08:00', '20:00'),
  ('Laboratorio de Redes',         'Pabellón 1', 205, 20, '09:00', '21:00'),
  ('Laboratorio de Electrónica',   'Pabellón 2', 310, 18, '08:30', '19:00'),
  ('Aula Multimedia',              'Pabellón 2', 115, 40, '08:00', '22:00')
) AS v(nombre, edificio, aula, capacidad, apertura, cierre)
WHERE NOT EXISTS (
  SELECT 1 FROM laboratorios l
  WHERE l.nombre = v.nombre AND l.edificio = v.edificio AND l.aula = v.aula
);

INSERT INTO equipamientos (nombre, tipo, marca, estado, laboratorio_id)
SELECT v.nombre, v.tipo, v.marca, v.estado, l.id
FROM (VALUES
  ('PC Docente A',          'Computadora', 'Dell',     'disponible',   'Laboratorio de Informática A'),
  ('PC Estudiante A1',     'Computadora', 'Lenovo',   'disponible',   'Laboratorio de Informática A'),
  ('Proyector A',          'Proyector',   'Epson',    'disponible',   'Laboratorio de Informática A'),
  ('PC Docente B',          'Computadora', 'HP',       'disponible',   'Laboratorio de Informática B'),
  ('PC Estudiante B1',     'Computadora', 'Lenovo',   'mantenimiento','Laboratorio de Informática B'),
  ('Router de Prácticas',   'Router',      'Cisco',    'disponible',   'Laboratorio de Redes'),
  ('Switch de Prácticas',   'Switch',      'Cisco',    'disponible',   'Laboratorio de Redes'),
  ('Osciloscopio',          'Instrumento', 'Rigol',    'disponible',   'Laboratorio de Electrónica'),
  ('Proyector Multimedia',  'Proyector',   'BenQ',     'disponible',   'Aula Multimedia'),
  ('Notebook Multimedia',   'Computadora', 'Asus',    'disponible',   'Aula Multimedia')
) AS v(nombre, tipo, marca, estado, laboratorio)
JOIN laboratorios l ON l.nombre = v.laboratorio
WHERE NOT EXISTS (
  SELECT 1 FROM equipamientos e
  WHERE e.nombre = v.nombre AND e.tipo = v.tipo AND e.laboratorio_id = l.id
);

INSERT INTO reservas (nombre_solicitante, email, fecha, hora_inicio, hora_fin, estado, equipamiento_id)
SELECT v.solicitante, v.email, v.fecha::date, v.inicio::time, v.fin::time, v.estado, e.id
FROM (VALUES
  ('Ana Pérez',       'ana.perez@example.com',       '2026-11-23', '09:00', '11:00', 'confirmada', 'PC Docente A',         'Laboratorio de Informática A'),
  ('Martín López',    'martin.lopez@example.com',    '2026-11-23', '11:30', '13:00', 'pendiente',  'Proyector A',         'Laboratorio de Informática A'),
  ('Lucía García',    'lucia.garcia@example.com',    '2026-11-24', '10:00', '12:00', 'confirmada', 'PC Docente B',         'Laboratorio de Informática B'),
  ('Sofía Fernández', 'sofia.fernandez@example.com', '2026-11-24', '14:00', '16:00', 'confirmada', 'Router de Prácticas',  'Laboratorio de Redes'),
  ('Diego Romero',    'diego.romero@example.com',    '2026-11-25', '09:00', '11:00', 'pendiente',  'Osciloscopio',         'Laboratorio de Electrónica'),
  ('Valentina Díaz',  'valentina.diaz@example.com',  '2026-11-25', '15:00', '17:00', 'confirmada', 'Proyector Multimedia', 'Aula Multimedia'),
  ('Tomás Silva',     'tomas.silva@example.com',     '2026-11-26', '08:30', '10:30', 'confirmada', 'PC Estudiante A1',    'Laboratorio de Informática A'),
  ('Camila Torres',   'camila.torres@example.com',   '2026-11-26', '13:00', '15:00', 'pendiente',  'Switch de Prácticas',  'Laboratorio de Redes'),
  ('Bruno Castro',    'bruno.castro@example.com',    '2026-11-27', '10:00', '12:00', 'confirmada', 'Notebook Multimedia',  'Aula Multimedia'),
  ('Julia Ruiz',      'julia.ruiz@example.com',      '2026-11-27', '14:00', '16:00', 'cancelada',  'PC Docente B',         'Laboratorio de Informática B')
) AS v(solicitante, email, fecha, inicio, fin, estado, equipamiento, laboratorio)
JOIN laboratorios l ON l.nombre = v.laboratorio
JOIN equipamientos e ON e.laboratorio_id = l.id AND e.nombre = v.equipamiento
WHERE NOT EXISTS (
  SELECT 1 FROM reservas r
  WHERE r.email = v.email AND r.fecha = v.fecha::date
    AND r.hora_inicio = v.inicio::time AND r.equipamiento_id = e.id
);

COMMIT;

-- Verificación de cantidad de registros:
SELECT 'laboratorios' AS tabla, COUNT(*) AS total FROM laboratorios
UNION ALL SELECT 'equipamientos', COUNT(*) FROM equipamientos
UNION ALL SELECT 'reservas', COUNT(*) FROM reservas;

