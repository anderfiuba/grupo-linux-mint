# grupo linux mint

## Como levantar

### FrontEnd

```bash
cd frontend
python3 -m http.server
```
para acceder: localhost:8000/

### Backend

Requisitos: Docker y Node.js.

```bash
docker compose up -d   # levanta PostgreSQL y carga schema.sql + seeds.sql
cd backend
npm start              # API en http://localhost:3000
```

> Los scripts de `database/scripts` solo se ejecutan la primera vez que se crea el volumen.
> Para recrear la base desde cero: `docker compose down -v` y de nuevo `docker compose up -d`.
> **Esto borra todos los datos de la base.**

Las reservas de ejemplo de `seeds.sql` usan fechas relativas al día en que se carga la base
(hoy, mañana, los próximos días y una pasada). Para actualizarlas, hay que recrear la base.

#### Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/laboratorios` | Lista laboratorios |
| GET | `/equipamientos` | Lista equipamientos (filtro opcional `?laboratorio_id=1`) |
| GET | `/equipamientos/:id` | Un equipamiento |
| POST | `/equipamientos` | Crea un equipamiento |
| PUT | `/equipamientos/:id` | Modifica un equipamiento |
| DELETE | `/equipamientos/:id` | Elimina un equipamiento (si no tiene reservas) |
| GET | `/reservas` | Lista reservas (filtros opcionales `?equipamiento_id=1&fecha=2026-11-23`) |
| GET | `/reservas/:id` | Una reserva |
| POST | `/reservas` | Crea una reserva |
| PUT | `/reservas/:id` | Modifica una reserva |
| DELETE | `/reservas/:id` | Elimina una reserva |

Ejemplo de equipamiento (`marca` es opcional; `estado`: `disponible` o `mantenimiento`):

```json
{
  "nombre": "Proyector A",
  "tipo": "Proyector",
  "marca": "Epson",
  "estado": "disponible",
  "laboratorio_id": 1
}
```

Ejemplo de reserva (`estado` es opcional: `pendiente` por defecto, `confirmada` o `cancelada`):

```json
{
  "nombre_solicitante": "Ana Pérez",
  "email": "ana@example.com",
  "fecha": "2026-11-23",
  "hora_inicio": "09:00",
  "hora_fin": "11:00",
  "equipamiento_id": 1
}
```

Reglas de las reservas: el equipamiento tiene que existir y no estar en mantenimiento,
el horario tiene que estar dentro del horario del laboratorio y no puede superponerse
con otra reserva no cancelada del mismo equipamiento en la misma fecha.
Las reservas canceladas no ocupan el equipo.

No se puede crear una reserva en una fecha anterior a hoy, ni cambiar la fecha o el horario de una
reserva si queda en una fecha pasada. Una reserva vieja sí se puede cancelar.

Regla de los equipamientos: un laboratorio no puede tener más equipamientos que su `capacidad`.
Se revisa al crear un equipamiento y al moverlo a otro laboratorio.

#### Códigos de respuesta

| Código | Cuándo |
|---|---|
| 200 | Consulta, modificación o borrado correcto |
| 201 | Creación correcta |
| 400 | Datos o id inválidos, laboratorio/equipamiento inexistente, horario fuera del laboratorio, reserva en una fecha pasada. Responde `{ "error": "...", "detalles": [...] }` |
| 404 | El equipamiento o la reserva no existe |
| 409 | Reserva superpuesta, equipamiento en mantenimiento, laboratorio con la capacidad completa, o equipamiento con reservas al intentar borrarlo |
| 500 | Error inesperado del servidor |

## Login administrativo

TurnoLab cuenta con una pantalla de acceso administrativo
mediante usuario y contraseña.

### Credenciales de demostración

- Usuario: admin
- Contraseña: admin

No existe un registro público de nuevos usuarios.

### Funcionamiento

1. El usuario ingresa sus credenciales en login.html.
2. El frontend realiza una petición POST a /auth/login.
3. El backend consulta las credenciales en PostgreSQL.
4. Si son correctas, se registra el estado de acceso
   mediante sessionStorage.
5. El usuario es redirigido al dashboard.
6. Al cerrar sesión, se elimina el estado almacenado
   y se redirige al login.

### Endpoint de autenticación

| Método | Endpoint    | Descripción               |
|--------|-------------|---------------------------|
| POST   | /auth/login | Verificar las credenciales |

### Respuestas HTTP

| Código | Descripción                  |
|--------|------------------------------|
| 200    | Credenciales correctas       |
| 400    | Campos obligatorios vacíos   |
| 401    | Credenciales incorrectas     |
| 500    | Error interno del servidor   |

### Actualización de una base de datos existente

Ejecutar las migraciones crear_usuarios.sql y
modificar_usuarios.sql, en ese orden, únicamente si
todavía no fueron aplicadas.

Registrar el administrador mediante la siguiente consulta:

    INSERT INTO usuarios (usuario, password)
    VALUES ('admin', 'admin')
    ON CONFLICT (usuario) DO UPDATE
    SET password = EXCLUDED.password;

Las instalaciones nuevas incluyen el administrador
mediante el archivo seeds.sql.

### Pruebas automatizadas

Desde la carpeta backend:

    npm test

El archivo auth.test.js verifica los escenarios exitosos
y los errores del endpoint de login.

### Alcance

La autenticación fue implementada con fines académicos.
Las credenciales son de demostración y se almacenan
en texto plano.

sessionStorage controla la navegación del frontend,
pero no constituye una protección real de la API.

Esta implementación no está destinada a producción.


#### Tests

Los tests usan el runner nativo de Node (`node:test`) y simulan la base de datos,
así que no hace falta tener Docker levantado:

```bash
cd backend
npm test
```

Los tests de integridad (claves foráneas, restricciones `CHECK` y datos de ejemplo) necesitan un
PostgreSQL real. Solo corren si existe la variable `TEST_DATABASE_URL`; si no, se saltean.
Trabajan en un esquema aparte y deshacen todo al final, así que no modifican los datos.

En Linux:

```bash
docker compose up -d
cd backend
TEST_DATABASE_URL=postgres://turnolab:turnolab123@localhost:5432/turnolab npm run test:db
```

En Windows (PowerShell):

```powershell
docker compose up -d
cd backend
$env:TEST_DATABASE_URL = "postgres://turnolab:turnolab123@localhost:5432/turnolab"
npm run test:db
```

