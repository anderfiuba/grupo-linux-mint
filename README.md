# TurnoLab

Sistema de gestión de laboratorios, equipamientos y reservas.

Proyecto académico — FIUBA | Grupo Linux Mint

## Tecnologías

- Frontend: HTML, CSS y JavaScript.
- Backend: Node.js y Express.
- Base de datos: PostgreSQL.
- Infraestructura: Docker Compose.

## Instalación y ejecución

Requisitos: Docker, Node.js y Python 3.

### Backend

Desde la raíz del proyecto:

```bash
docker compose up -d
cd backend
npm install
npm start
```

API: http://localhost:3000

### Frontend

Desde la raíz del proyecto, en otra terminal:

```bash
cd frontend
python3 -m http.server
```

Aplicación: http://localhost:8000

### Base de datos

La base de datos se inicializa automáticamente mediante 
`schema.sql` y `seeds.sql` al crear el volumen.

Para reiniciarla y actualizar los datos de ejemplo:

```bash
docker compose down -v
docker compose up -d
```

**Advertencia:** esta operación elimina todos los datos existentes.

## Acceso administrativo

Credenciales de demostración:

| Usuario | Contraseña |
|---------|------------|
| admin   | admin      |

No existe registro público de usuarios.

En bases de datos existentes, aplicar las migraciones
`crear_usuarios.sql` y `modificar_usuarios.sql`, en ese orden,
si aún no fueron ejecutadas.

Luego, registrar el administrador:

```sql
INSERT INTO usuarios (usuario, password)
VALUES ('admin', 'admin')
ON CONFLICT (usuario) DO UPDATE
SET password = EXCLUDED.password;
```

La autenticación tiene fines académicos, utiliza credenciales
en texto plano y no protege la API. No es apta para producción.

## API REST

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/auth/login` | Iniciar sesión |
| GET | `/laboratorios` | Listar laboratorios |
| GET | `/equipamientos` | Listar equipamientos |
| GET | `/equipamientos/:id` | Obtener equipamiento |
| POST | `/equipamientos` | Crear equipamiento |
| PUT | `/equipamientos/:id` | Actualizar equipamiento |
| DELETE | `/equipamientos/:id` | Eliminar equipamiento |
| GET | `/reservas` | Listar reservas |
| GET | `/reservas/:id` | Obtener reserva |
| POST | `/reservas` | Crear reserva |
| PUT | `/reservas/:id` | Actualizar reserva |
| DELETE | `/reservas/:id` | Eliminar reserva |

### Filtros disponibles

- Equipamientos: `?laboratorio_id=1`
- Reservas: `?equipamiento_id=1&fecha=2026-12-15`

### Códigos HTTP

| Código | Descripción |
|--------|-------------|
| 200 | Operación exitosa |
| 201 | Recurso creado |
| 400 | Solicitud inválida |
| 401 | Credenciales incorrectas |
| 404 | Recurso no encontrado |
| 409 | Conflicto con las reglas de negocio |
| 500 | Error interno del servidor |

## Reglas de negocio

- Los laboratorios tienen una capacidad máxima de equipamientos.
- No se pueden eliminar equipamientos con reservas asociadas.
- No se pueden reservar equipamientos en mantenimiento.
- Las reservas deben respetar el horario del laboratorio.
- No se permiten reservas superpuestas ni nuevas reservas en fechas pasadas.
- No se pueden reprogramar reservas a fechas pasadas.
- Las reservas canceladas no ocupan equipamientos.
- Las reservas pasadas pueden cancelarse.

## Pruebas automatizadas

### Tests de backend

Utilizan `node:test` y no requieren PostgreSQL en ejecución.

```bash
cd backend
npm test
```

### Tests de integración con PostgreSQL

Desde la raíz del proyecto:

```bash
docker compose up -d
cd backend
```

**Linux:**

```bash
TEST_DATABASE_URL=postgres://turnolab:turnolab123@localhost:5432/turnolab npm run test:db
```

**Windows (PowerShell):**

```powershell
$env:TEST_DATABASE_URL = "postgres://turnolab:turnolab123@localhost:5432/turnolab"
npm run test:db
```

Las pruebas utilizan un esquema independiente y no modifican
los datos de la aplicación.

## Integrantes

- Anderson Cavalcante Brayner
- Justo Ramos Mejía
- Martín Alejandro Salguero
- Violeta Piñeiro Campana