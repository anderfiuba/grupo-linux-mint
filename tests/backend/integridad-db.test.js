// Tests de integridad contra un PostgreSQL real.
// Solo corren si existe TEST_DATABASE_URL (ver README). Si no, se saltean.
//
// Todo pasa dentro de una transacción y en un esquema propio, que se deshacen con
// ROLLBACK al final: no se modifican los datos de la base.
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const URL_BASE = process.env.TEST_DATABASE_URL;

// Códigos de error de PostgreSQL.
const CLAVE_FORANEA = "23503";
const CHECK = "23514";

async function leerScript(nombre) {
    const ruta = new URL(`../../database/scripts/${nombre}`, import.meta.url);
    const sql = await readFile(ruta, "utf8");
    // Se quitan BEGIN y COMMIT para que el script no cierre la transacción del test.
    return sql.replace(/^[ \t]*(BEGIN|COMMIT);[ \t]*\r?$/gm, "");
}

if (!URL_BASE) {
    it("integridad contra PostgreSQL", (t) => {
        t.skip("Falta TEST_DATABASE_URL: no se prueba contra PostgreSQL real");
    });
} else {
    describe("Integridad contra PostgreSQL", () => {
        let cliente;
        let seeds;

        before(async () => {
            // pg está instalado en backend/node_modules, por eso se busca desde ahí.
            const require = createRequire(new URL("../../backend/package.json", import.meta.url));
            const { Client } = require("pg");
            cliente = new Client({ connectionString: URL_BASE });
            await cliente.connect();
            await cliente.query("BEGIN");
            await cliente.query("CREATE SCHEMA prueba_integridad");
            await cliente.query("SET LOCAL search_path TO prueba_integridad");
            await cliente.query(await leerScript("schema.sql"));
            seeds = await leerScript("seeds.sql");
            await cliente.query(seeds);
        });

        after(async () => {
            try {
                await cliente?.query("ROLLBACK");
            } finally {
                await cliente?.end();
            }
        });

        // Un error corta la transacción: con SAVEPOINT volvemos al punto anterior y seguimos.
        async function debeFallar(codigo, sql, params = []) {
            await cliente.query("SAVEPOINT caso");
            try {
                await assert.rejects(cliente.query(sql, params), (error) => {
                    assert.equal(error.code, codigo, error.message);
                    return true;
                });
            } finally {
                await cliente.query("ROLLBACK TO SAVEPOINT caso");
            }
        }

        async function filas(sql) {
            return (await cliente.query(sql)).rows;
        }

        const INSERTAR_LABORATORIO = `
            INSERT INTO laboratorios
            (nombre, edificio, aula, capacidad, horario_apertura, horario_cierre)
            VALUES ('Prueba', 'Pabellón 1', 1, $1, $2, $3)`;

        const INSERTAR_RESERVA = `
            INSERT INTO reservas
            (nombre_solicitante, email, fecha, hora_inicio, hora_fin, estado, equipamiento_id)
            VALUES ('Prueba', 'prueba@example.com', CURRENT_DATE, $1, $2, 'pendiente', $3)`;

        it("rechaza un equipamiento con un laboratorio inexistente", async () => {
            await debeFallar(
                CLAVE_FORANEA,
                `INSERT INTO equipamientos (nombre, tipo, estado, laboratorio_id)
                 VALUES ('Prueba', 'Otro', 'disponible', 999999)`
            );
        });

        it("rechaza una reserva con un equipamiento inexistente", async () => {
            await debeFallar(CLAVE_FORANEA, INSERTAR_RESERVA, ["09:00", "10:00", 999999]);
        });

        it("no permite borrar un laboratorio con equipamientos", async () => {
            const [{ id }] = await filas("SELECT laboratorio_id AS id FROM equipamientos LIMIT 1");
            await debeFallar(CLAVE_FORANEA, "DELETE FROM laboratorios WHERE id = $1", [id]);
        });

        it("no permite borrar un equipamiento con reservas", async () => {
            const [{ id }] = await filas("SELECT equipamiento_id AS id FROM reservas LIMIT 1");
            await debeFallar(CLAVE_FORANEA, "DELETE FROM equipamientos WHERE id = $1", [id]);
        });

        it("rechaza un laboratorio con capacidad 0 o negativa", async () => {
            await debeFallar(CHECK, INSERTAR_LABORATORIO, [0, "08:00", "20:00"]);
            await debeFallar(CHECK, INSERTAR_LABORATORIO, [-5, "08:00", "20:00"]);
        });

        it("rechaza un laboratorio que no cierra después de abrir", async () => {
            await debeFallar(CHECK, INSERTAR_LABORATORIO, [10, "20:00", "08:00"]);
            await debeFallar(CHECK, INSERTAR_LABORATORIO, [10, "08:00", "08:00"]);
        });

        it("rechaza una reserva que no termina después de empezar", async () => {
            const [{ id }] = await filas("SELECT id FROM equipamientos LIMIT 1");
            await debeFallar(CHECK, INSERTAR_RESERVA, ["11:00", "09:00", id]);
            await debeFallar(CHECK, INSERTAR_RESERVA, ["09:00", "09:00", id]);
        });

        it("los seeds no tienen reservas activas superpuestas", async () => {
            const superpuestas = await filas(`
                SELECT a.id, b.id AS otra
                FROM reservas a
                JOIN reservas b
                  ON b.equipamiento_id = a.equipamiento_id
                 AND b.fecha = a.fecha
                 AND b.id > a.id
                 AND a.hora_inicio < b.hora_fin
                 AND a.hora_fin > b.hora_inicio
                WHERE a.estado <> 'cancelada' AND b.estado <> 'cancelada'`);
            assert.deepEqual(superpuestas, []);
        });

        it("los seeds no tienen reservas fuera del horario del laboratorio", async () => {
            const fuera = await filas(`
                SELECT r.id
                FROM reservas r
                JOIN equipamientos e ON e.id = r.equipamiento_id
                JOIN laboratorios l ON l.id = e.laboratorio_id
                WHERE r.hora_inicio < l.horario_apertura OR r.hora_fin > l.horario_cierre`);
            assert.deepEqual(fuera, []);
        });

        it("los seeds tienen reservas de hoy, futuras y pasadas", async () => {
            const [cantidad] = await filas(`
                SELECT COUNT(*) FILTER (WHERE fecha = CURRENT_DATE)::int AS hoy,
                       COUNT(*) FILTER (WHERE fecha > CURRENT_DATE)::int AS futuras,
                       COUNT(*) FILTER (WHERE fecha < CURRENT_DATE)::int AS pasadas
                FROM reservas`);
            assert.ok(cantidad.hoy > 0);
            assert.ok(cantidad.futuras > 0);
            assert.ok(cantidad.pasadas > 0);
        });

        it("los seeds se pueden correr dos veces sin duplicar datos", async () => {
            const contar = `
                SELECT (SELECT COUNT(*)::int FROM laboratorios) AS laboratorios,
                       (SELECT COUNT(*)::int FROM equipamientos) AS equipamientos,
                       (SELECT COUNT(*)::int FROM reservas) AS reservas`;
            const antes = await filas(contar);
            assert.ok(antes[0].reservas > 0);
            await cliente.query(seeds);
            assert.deepEqual(await filas(contar), antes);
        });
    });
}
