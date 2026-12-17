// Utilidades compartidas por los tests de endpoints.
// Importante: NODE_ENV se setea ANTES de importar app, para que no levante el puerto 3000.
process.env.NODE_ENV = "test";

const { default: app } = await import("../../backend/app.js");
const { default: pool } = await import("../../backend/pool.js");

const { fechaLocal } = await import("../../backend/services/validaciones.js");

export { app, pool };

// Levanta la app en un puerto libre que elige el sistema (puerto 0).
export function iniciarServidor() {
    return new Promise((resolve) => {
        const servidor = app.listen(0, () => {
            const { port } = servidor.address();
            resolve({ servidor, url: `http://127.0.0.1:${port}` });
        });
    });
}

// Reemplaza pool.query por una función falsa: no hace falta una base de datos real.
// `responder(sql, params)` decide qué filas devolver según la consulta.
// Devuelve la lista de consultas recibidas para poder revisarlas en el test.
export function simularBase(t, responder) {
    const consultas = [];
    t.mock.method(pool, "query", async (sql, params = []) => {
        consultas.push({ sql, params });
        const filas = await responder(sql, params);
        return { rows: filas ?? [] };
    });
    return consultas;
}

// Fecha YYYY-MM-DD a `dias` días de hoy (negativo = pasado), para que los tests no venzan.
export function fechaEnDias(dias) {
    const fecha = new Date();
    fecha.setHours(12, 0, 0, 0);
    fecha.setDate(fecha.getDate() + dias);
    return fechaLocal(fecha);
}

export async function pedir(url, metodo = "GET", cuerpo) {
    const opciones = { method: metodo, headers: {} };
    if (cuerpo !== undefined) {
        opciones.headers["Content-Type"] = "application/json";
        opciones.body = typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo);
    }
    const respuesta = await fetch(url, opciones);
    const datos = await respuesta.json();
    return { status: respuesta.status, datos };
}
