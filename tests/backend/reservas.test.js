import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { fechaEnDias, iniciarServidor, pedir, simularBase } from "./ayudante.js";

let servidor;
let url;

before(async () => {
    ({ servidor, url } = await iniciarServidor());
});

after(() => {
    servidor.close();
});

const FECHA = fechaEnDias(7);

const nueva = {
    nombre_solicitante: "Ana Pérez",
    email: "ana@example.com",
    fecha: FECHA,
    hora_inicio: "09:00",
    hora_fin: "11:00",
    equipamiento_id: 1
};

// Equipo disponible en un laboratorio que abre de 08:00 a 20:00.
const equipoDisponible = {
    id: 1,
    estado: "disponible",
    horario_apertura: "08:00:00",
    horario_cierre: "20:00:00"
};

// Arma una base simulada para las reglas de reservas.
function baseReservas({ equipo = equipoDisponible, superpuestas = [], existe = true, anterior = {} } = {}) {
    return (sql, params) => {
        if (sql.includes("FROM equipamientos e")) return equipo ? [equipo] : [];
        if (sql.includes("estado <> 'cancelada'")) {
            return typeof superpuestas === "function" ? superpuestas(params) : superpuestas;
        }
        if (sql.includes("to_char(fecha")) {
            return existe
                ? [{ id: params[0], fecha: FECHA, hora_inicio: "09:00:00", hora_fin: "11:00:00", ...anterior }]
                : [];
        }
        if (sql.includes("INSERT")) return [{ id: 50, ...nueva, estado: params[5] }];
        if (sql.includes("UPDATE")) return [{ id: params[7], estado: params[5] }];
        return [];
    };
}

const consultaDe = (consultas, texto) => consultas.find((c) => c.sql.includes(texto));

describe("GET /reservas", () => {
    it("lista todas las reservas", async (t) => {
        const consultas = simularBase(t, () => [{ id: 1 }, { id: 2 }]);
        const { status, datos } = await pedir(`${url}/reservas`);
        assert.equal(status, 200);
        assert.equal(datos.length, 2);
        assert.doesNotMatch(consultas[0].sql, /WHERE/);
    });

    it("filtra por equipamiento_id y fecha", async (t) => {
        const consultas = simularBase(t, () => []);
        const { status } = await pedir(`${url}/reservas?equipamiento_id=2&fecha=2026-11-24`);
        assert.equal(status, 200);
        assert.match(consultas[0].sql, /equipamiento_id = \$1 AND fecha = \$2/);
        assert.deepEqual(consultas[0].params, [2, "2026-11-24"]);
    });

    it("filtra solo por fecha", async (t) => {
        const consultas = simularBase(t, () => []);
        await pedir(`${url}/reservas?fecha=2026-11-24`);
        assert.match(consultas[0].sql, /WHERE fecha = \$1/);
    });

    it("responde 400 si los filtros son inválidos", async (t) => {
        const consultas = simularBase(t, () => []);
        const { status, datos } = await pedir(`${url}/reservas?equipamiento_id=x&fecha=2026-02-30`);
        assert.equal(status, 400);
        assert.equal(datos.detalles.length, 2);
        assert.equal(consultas.length, 0);
    });
});

describe("GET /reservas/:id", () => {
    it("devuelve la reserva", async (t) => {
        simularBase(t, () => [{ id: 7 }]);
        const { status, datos } = await pedir(`${url}/reservas/7`);
        assert.equal(status, 200);
        assert.equal(datos.id, 7);
    });

    it("responde 404 si no existe", async (t) => {
        simularBase(t, () => []);
        const { status } = await pedir(`${url}/reservas/99`);
        assert.equal(status, 404);
    });

    it("responde 400 si el id no es entero", async (t) => {
        simularBase(t, () => []);
        const { status } = await pedir(`${url}/reservas/abc`);
        assert.equal(status, 400);
    });
});

describe("POST /reservas", () => {
    it("crea la reserva con estado 'pendiente' por defecto", async (t) => {
        const consultas = simularBase(t, baseReservas());
        const { status, datos } = await pedir(`${url}/reservas`, "POST", nueva);
        assert.equal(status, 201);
        assert.equal(datos.estado, "pendiente");
        const insert = consultaDe(consultas, "INSERT");
        assert.deepEqual(insert.params, [
            "Ana Pérez", "ana@example.com", FECHA, "09:00", "11:00", "pendiente", 1
        ]);
    });

    it("respeta el estado enviado", async (t) => {
        simularBase(t, baseReservas());
        const { status, datos } = await pedir(`${url}/reservas`, "POST", { ...nueva, estado: "confirmada" });
        assert.equal(status, 201);
        assert.equal(datos.estado, "confirmada");
    });

    it("responde 400 con detalles si el cuerpo es inválido", async (t) => {
        const consultas = simularBase(t, baseReservas());
        const { status, datos } = await pedir(`${url}/reservas`, "POST", {
            ...nueva,
            email: "no-es-mail",
            hora_fin: "08:00"
        });
        assert.equal(status, 400);
        assert.equal(datos.detalles.length, 2);
        assert.equal(consultas.length, 0);
    });

    it("responde 400 si el equipamiento no existe", async (t) => {
        simularBase(t, baseReservas({ equipo: null }));
        const { status, datos } = await pedir(`${url}/reservas`, "POST", nueva);
        assert.equal(status, 400);
        assert.match(datos.error, /equipamiento/);
    });

    it("responde 409 si el equipamiento está en mantenimiento", async (t) => {
        const consultas = simularBase(t, baseReservas({
            equipo: { ...equipoDisponible, estado: "mantenimiento" }
        }));
        const { status, datos } = await pedir(`${url}/reservas`, "POST", nueva);
        assert.equal(status, 409);
        assert.match(datos.error, /mantenimiento/);
        assert.equal(consultaDe(consultas, "INSERT"), undefined);
    });

    it("responde 400 si empieza antes de que abra el laboratorio", async (t) => {
        simularBase(t, baseReservas());
        const { status, datos } = await pedir(`${url}/reservas`, "POST", {
            ...nueva,
            hora_inicio: "07:30",
            hora_fin: "09:00"
        });
        assert.equal(status, 400);
        assert.match(datos.error, /horario/);
    });

    it("responde 400 si termina después de que cierre el laboratorio", async (t) => {
        simularBase(t, baseReservas());
        const { status } = await pedir(`${url}/reservas`, "POST", {
            ...nueva,
            hora_inicio: "19:00",
            hora_fin: "20:30"
        });
        assert.equal(status, 400);
    });

    it("permite reservar justo en la apertura y el cierre", async (t) => {
        simularBase(t, baseReservas());
        const { status } = await pedir(`${url}/reservas`, "POST", {
            ...nueva,
            hora_inicio: "08:00",
            hora_fin: "20:00"
        });
        assert.equal(status, 201);
    });

    it("responde 409 si se superpone con otra reserva", async (t) => {
        const consultas = simularBase(t, baseReservas({
            superpuestas: [{ id: 3, hora_inicio: "10:00:00", hora_fin: "12:00:00" }]
        }));
        const { status, datos } = await pedir(`${url}/reservas`, "POST", nueva);
        assert.equal(status, 409);
        assert.match(datos.detalles[0], /reserva 3/);

        // La consulta compara nuevo_inicio < fin_existente y nuevo_fin > inicio_existente.
        const consulta = consultaDe(consultas, "estado <> 'cancelada'");
        assert.match(consulta.sql, /hora_inicio < \$4/);
        assert.match(consulta.sql, /hora_fin > \$3/);
        assert.deepEqual(consulta.params, [1, FECHA, "09:00", "11:00", null]);
    });

    it("una reserva cancelada no bloquea ni se bloquea", async (t) => {
        const consultas = simularBase(t, baseReservas({
            superpuestas: [{ id: 3, hora_inicio: "10:00:00", hora_fin: "12:00:00" }]
        }));
        const { status } = await pedir(`${url}/reservas`, "POST", { ...nueva, estado: "cancelada" });
        assert.equal(status, 201);
        assert.equal(consultaDe(consultas, "estado <> 'cancelada'"), undefined);
    });

    it("responde 500 si falla la base", async (t) => {
        t.mock.method(console, "error", () => {});
        simularBase(t, () => {
            throw new Error("sin conexión");
        });
        const { status } = await pedir(`${url}/reservas`, "POST", nueva);
        assert.equal(status, 500);
    });
});

describe("Reservas en fechas pasadas", () => {
    const AYER = fechaEnDias(-1);

    it("POST responde 400 si la fecha ya pasó", async (t) => {
        const consultas = simularBase(t, baseReservas());
        const { status, datos } = await pedir(`${url}/reservas`, "POST", { ...nueva, fecha: AYER });
        assert.equal(status, 400);
        assert.match(datos.error, /fecha pasada/);
        assert.equal(consultas.length, 0);
    });

    it("POST acepta una reserva para hoy", async (t) => {
        simularBase(t, baseReservas());
        const { status } = await pedir(`${url}/reservas`, "POST", { ...nueva, fecha: fechaEnDias(0) });
        assert.equal(status, 201);
    });

    it("PUT responde 400 si mueve la reserva a una fecha pasada", async (t) => {
        const consultas = simularBase(t, baseReservas());
        const { status, datos } = await pedir(`${url}/reservas/8`, "PUT", { ...nueva, fecha: AYER });
        assert.equal(status, 400);
        assert.match(datos.error, /fecha pasada/);
        assert.equal(consultaDe(consultas, "UPDATE"), undefined);
    });

    it("PUT responde 400 si cambia el horario de una reserva vieja", async (t) => {
        simularBase(t, baseReservas({ anterior: { fecha: AYER } }));
        const { status } = await pedir(`${url}/reservas/8`, "PUT", {
            ...nueva,
            fecha: AYER,
            hora_fin: "12:00"
        });
        assert.equal(status, 400);
    });

    it("PUT permite cancelar una reserva vieja sin cambiar fecha ni horario", async (t) => {
        simularBase(t, baseReservas({ anterior: { fecha: AYER } }));
        const { status, datos } = await pedir(`${url}/reservas/8`, "PUT", {
            ...nueva,
            fecha: AYER,
            estado: "cancelada"
        });
        assert.equal(status, 200);
        assert.equal(datos.estado, "cancelada");
    });
});

describe("PUT /reservas/:id", () => {
    it("modifica la reserva", async (t) => {
        simularBase(t, baseReservas());
        const { status, datos } = await pedir(`${url}/reservas/8`, "PUT", { ...nueva, estado: "confirmada" });
        assert.equal(status, 200);
        assert.equal(datos.id, 8);
        assert.equal(datos.estado, "confirmada");
    });

    it("excluye la propia reserva al buscar superposiciones", async (t) => {
        const consultas = simularBase(t, baseReservas());
        await pedir(`${url}/reservas/8`, "PUT", nueva);
        const consulta = consultaDe(consultas, "estado <> 'cancelada'");
        assert.match(consulta.sql, /id <> \$5/);
        assert.equal(consulta.params[4], 8);
    });

    it("responde 409 si se superpone con otra reserva", async (t) => {
        simularBase(t, baseReservas({
            superpuestas: [{ id: 2, hora_inicio: "08:00:00", hora_fin: "09:30:00" }]
        }));
        const { status } = await pedir(`${url}/reservas/8`, "PUT", nueva);
        assert.equal(status, 409);
    });

    it("responde 404 si la reserva no existe", async (t) => {
        const consultas = simularBase(t, baseReservas({ existe: false }));
        const { status } = await pedir(`${url}/reservas/99`, "PUT", nueva);
        assert.equal(status, 404);
        assert.equal(consultas.length, 1);
    });

    it("responde 400 si el id no es entero", async (t) => {
        simularBase(t, baseReservas());
        const { status } = await pedir(`${url}/reservas/-1`, "PUT", nueva);
        assert.equal(status, 400);
    });

    it("responde 400 si el cuerpo es inválido", async (t) => {
        simularBase(t, baseReservas());
        const { status } = await pedir(`${url}/reservas/8`, "PUT", { ...nueva, fecha: "mañana" });
        assert.equal(status, 400);
    });

    it("permite cancelar aunque el equipo esté en mantenimiento", async (t) => {
        simularBase(t, baseReservas({
            equipo: { ...equipoDisponible, estado: "mantenimiento" }
        }));
        const { status } = await pedir(`${url}/reservas/8`, "PUT", { ...nueva, estado: "cancelada" });
        assert.equal(status, 200);
    });
});

describe("Casos límite de reservas", () => {
    // Otra reserva activa de 11:00 a 13:00. Aplica la misma condición que la consulta real.
    const otra = { id: 3, hora_inicio: "11:00", hora_fin: "13:00" };
    const chocaConOtra = ([, , inicio, fin]) =>
        otra.hora_inicio < fin && otra.hora_fin > inicio ? [otra] : [];

    const horarios = [
        ["termina justo cuando empieza otra", "09:00", "11:00", 201],
        ["empieza justo cuando termina otra", "13:00", "14:00", 201],
        ["se pisa un minuto con el comienzo de otra", "09:00", "11:01", 409],
        ["está contenida dentro de otra", "11:30", "12:00", 409],
        ["contiene por completo a otra", "10:00", "14:00", 409],
        ["tiene el mismo horario que otra", "11:00", "13:00", 409],
        ["empieza y termina a la misma hora", "09:00", "09:00", 400],
        ["empieza un minuto antes de la apertura", "07:59", "09:00", 400],
        ["termina un minuto después del cierre", "19:00", "20:01", 400]
    ];
    for (const [caso, hora_inicio, hora_fin, esperado] of horarios) {
        it(`POST responde ${esperado} si la reserva ${caso}`, async (t) => {
            simularBase(t, baseReservas({ superpuestas: chocaConOtra }));
            const { status } = await pedir(`${url}/reservas`, "POST", { ...nueva, hora_inicio, hora_fin });
            assert.equal(status, esperado);
        });
    }

    it("PUT responde 409 al reactivar una cancelada que choca con otra", async (t) => {
        const consultas = simularBase(t, baseReservas({ superpuestas: [otra] }));
        const { status } = await pedir(`${url}/reservas/8`, "PUT", { ...nueva, estado: "pendiente" });
        assert.equal(status, 409);
        assert.equal(consultaDe(consultas, "UPDATE"), undefined);
    });

    it("POST responde 400 con el 29 de febrero de un año no bisiesto", async (t) => {
        simularBase(t, baseReservas());
        const { status, datos } = await pedir(`${url}/reservas`, "POST", { ...nueva, fecha: "2026-02-29" });
        assert.equal(status, 400);
        assert.match(datos.detalles[0], /fecha real/);
    });

    for (const cuerpo of [undefined, {}, [], "null", '"texto"', "5"]) {
        it(`POST responde 400 con el cuerpo ${JSON.stringify(cuerpo)}`, async (t) => {
            const consultas = simularBase(t, baseReservas());
            const { status } = await pedir(`${url}/reservas`, "POST", cuerpo);
            assert.equal(status, 400);
            assert.equal(consultas.length, 0);
        });
    }

    for (const id of ["abc", "-1", "0", "1.5", "2147483648"]) {
        it(`GET, PUT y DELETE responden 400 con el id ${id}`, async (t) => {
            const consultas = simularBase(t, baseReservas());
            for (const [metodo, cuerpo] of [["GET"], ["PUT", nueva], ["DELETE"]]) {
                const { status } = await pedir(`${url}/reservas/${id}`, metodo, cuerpo);
                assert.equal(status, 400, metodo);
            }
            assert.equal(consultas.length, 0);
        });
    }
});

describe("DELETE /reservas/:id", () => {
    it("elimina la reserva", async (t) => {
        simularBase(t, () => [{ id: 4 }]);
        const { status, datos } = await pedir(`${url}/reservas/4`, "DELETE");
        assert.equal(status, 200);
        assert.equal(datos.mensaje, "Reserva eliminada");
    });

    it("responde 404 si no existe", async (t) => {
        simularBase(t, () => []);
        const { status } = await pedir(`${url}/reservas/99`, "DELETE");
        assert.equal(status, 404);
    });

    it("responde 400 si el id no es entero", async (t) => {
        simularBase(t, () => []);
        const { status } = await pedir(`${url}/reservas/xyz`, "DELETE");
        assert.equal(status, 400);
    });
});
