import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { iniciarServidor, pedir, simularBase } from "./ayudante.js";

let servidor;
let url;

before(async () => {
    ({ servidor, url } = await iniciarServidor());
});

after(() => {
    servidor.close();
});

const nuevo = {
    nombre: "Proyector A",
    tipo: "Proyector",
    marca: "Epson",
    estado: "disponible",
    laboratorio_id: 1
};

describe("GET /equipamientos", () => {
    it("lista todos los equipamientos", async (t) => {
        const consultas = simularBase(t, () => [{ id: 1, ...nuevo }]);
        const { status, datos } = await pedir(`${url}/equipamientos`);
        assert.equal(status, 200);
        assert.equal(datos.length, 1);
        assert.deepEqual(consultas[0].params, []);
    });

    it("filtra por laboratorio_id", async (t) => {
        const consultas = simularBase(t, () => []);
        const { status } = await pedir(`${url}/equipamientos?laboratorio_id=3`);
        assert.equal(status, 200);
        assert.match(consultas[0].sql, /WHERE laboratorio_id = \$1/);
        assert.deepEqual(consultas[0].params, [3]);
    });

    it("responde 400 si el filtro no es entero", async (t) => {
        simularBase(t, () => []);
        const { status, datos } = await pedir(`${url}/equipamientos?laboratorio_id=abc`);
        assert.equal(status, 400);
        assert.ok(datos.detalles.length > 0);
    });

    it("responde 500 si falla la base", async (t) => {
        t.mock.method(console, "error", () => {});
        simularBase(t, () => {
            throw new Error("sin conexión");
        });
        const { status, datos } = await pedir(`${url}/equipamientos`);
        assert.equal(status, 500);
        assert.ok(datos.error);
    });
});

describe("GET /equipamientos/:id", () => {
    it("devuelve el equipamiento", async (t) => {
        simularBase(t, () => [{ id: 4, ...nuevo }]);
        const { status, datos } = await pedir(`${url}/equipamientos/4`);
        assert.equal(status, 200);
        assert.equal(datos.id, 4);
    });

    it("responde 404 si no existe", async (t) => {
        simularBase(t, () => []);
        const { status } = await pedir(`${url}/equipamientos/99`);
        assert.equal(status, 404);
    });

    it("responde 400 si el id no es entero", async (t) => {
        const consultas = simularBase(t, () => []);
        const { status, datos } = await pedir(`${url}/equipamientos/abc`);
        assert.equal(status, 400);
        assert.ok(datos.detalles);
        assert.equal(consultas.length, 0);
    });
});

describe("POST /equipamientos", () => {
    it("crea el equipamiento y responde 201", async (t) => {
        const consultas = simularBase(t, (sql, params) => {
            if (sql.includes("FROM laboratorios")) return [{ id: 1, capacidad: 30, ocupados: 3 }];
            if (sql.includes("INSERT")) return [{ id: 11, ...nuevo }];
        });
        const { status, datos } = await pedir(`${url}/equipamientos`, "POST", nuevo);
        assert.equal(status, 201);
        assert.equal(datos.id, 11);
        assert.deepEqual(consultas[1].params, ["Proyector A", "Proyector", "Epson", "disponible", 1]);
    });

    it("guarda marca null si no se envía", async (t) => {
        const { marca, ...sinMarca } = nuevo;
        const consultas = simularBase(t, (sql) => {
            if (sql.includes("FROM laboratorios")) return [{ id: 1, capacidad: 30, ocupados: 3 }];
            if (sql.includes("INSERT")) return [{ id: 12 }];
        });
        const { status } = await pedir(`${url}/equipamientos`, "POST", sinMarca);
        assert.equal(status, 201);
        assert.equal(consultas[1].params[2], null);
    });

    it("responde 400 con detalles si el cuerpo es inválido", async (t) => {
        const consultas = simularBase(t, () => []);
        const { status, datos } = await pedir(`${url}/equipamientos`, "POST", { nombre: "" });
        assert.equal(status, 400);
        assert.equal(datos.error, "Datos inválidos");
        assert.ok(datos.detalles.length >= 3);
        assert.equal(consultas.length, 0);
    });

    it("responde 400 si el JSON está mal escrito", async (t) => {
        simularBase(t, () => []);
        const { status, datos } = await pedir(`${url}/equipamientos`, "POST", "{nombre:");
        assert.equal(status, 400);
        assert.ok(datos.detalles);
    });

    it("responde 400 si no se envía cuerpo", async (t) => {
        simularBase(t, () => []);
        const { status } = await pedir(`${url}/equipamientos`, "POST");
        assert.equal(status, 400);
    });

    it("responde 400 si el laboratorio no existe", async (t) => {
        const consultas = simularBase(t, () => []);
        const { status, datos } = await pedir(`${url}/equipamientos`, "POST", nuevo);
        assert.equal(status, 400);
        assert.match(datos.error, /laboratorio/);
        assert.equal(consultas.length, 1);
    });
});

describe("PUT /equipamientos/:id", () => {
    it("modifica el equipamiento", async (t) => {
        const consultas = simularBase(t, (sql) => {
            if (sql.includes("FROM laboratorios")) return [{ id: 1, capacidad: 30, ocupados: 3 }];
            if (sql.includes("UPDATE")) return [{ id: 3, ...nuevo, estado: "mantenimiento" }];
        });
        const { status, datos } = await pedir(`${url}/equipamientos/3`, "PUT", {
            ...nuevo,
            estado: "mantenimiento"
        });
        assert.equal(status, 200);
        assert.equal(datos.estado, "mantenimiento");
        assert.equal(consultas[1].params.at(-1), 3);
    });

    it("responde 404 si no existe", async (t) => {
        simularBase(t, (sql) => {
            if (sql.includes("FROM laboratorios")) return [{ id: 1, capacidad: 30, ocupados: 3 }];
            return [];
        });
        const { status } = await pedir(`${url}/equipamientos/99`, "PUT", nuevo);
        assert.equal(status, 404);
    });

    it("responde 400 si el id no es entero", async (t) => {
        simularBase(t, () => []);
        const { status } = await pedir(`${url}/equipamientos/1.5`, "PUT", nuevo);
        assert.equal(status, 400);
    });

    it("responde 400 si el cuerpo es inválido", async (t) => {
        simularBase(t, () => []);
        const { status, datos } = await pedir(`${url}/equipamientos/3`, "PUT", { ...nuevo, estado: "roto" });
        assert.equal(status, 400);
        assert.match(datos.detalles[0], /estado/);
    });

    it("responde 400 si el laboratorio no existe", async (t) => {
        simularBase(t, () => []);
        const { status } = await pedir(`${url}/equipamientos/3`, "PUT", nuevo);
        assert.equal(status, 400);
    });
});

describe("Capacidad del laboratorio", () => {
    // Base simulada: un laboratorio con `ocupados` de 5 lugares y un equipo que hoy está en `labActual`.
    function baseCapacidad({ ocupados, labActual = 1 }) {
        return (sql, params) => {
            if (sql.includes("FROM laboratorios")) return [{ id: params[0], capacidad: 5, ocupados }];
            if (sql.startsWith("SELECT laboratorio_id")) {
                return labActual === null ? [] : [{ laboratorio_id: labActual }];
            }
            if (sql.includes("INSERT") || sql.includes("UPDATE")) return [{ id: 3, ...nuevo }];
            return [];
        };
    }
    const escribio = (consultas) => consultas.some((c) => /INSERT|UPDATE/.test(c.sql));

    it("POST permite ocupar el último lugar", async (t) => {
        simularBase(t, baseCapacidad({ ocupados: 4 }));
        const { status } = await pedir(`${url}/equipamientos`, "POST", nuevo);
        assert.equal(status, 201);
    });

    it("POST responde 409 si el laboratorio está lleno", async (t) => {
        const consultas = simularBase(t, baseCapacidad({ ocupados: 5 }));
        const { status, datos } = await pedir(`${url}/equipamientos`, "POST", nuevo);
        assert.equal(status, 409);
        assert.match(datos.error, /capacidad/);
        assert.match(datos.detalles[0], /5/);
        assert.equal(escribio(consultas), false);
    });

    it("PUT responde 409 si mueve el equipo a un laboratorio lleno", async (t) => {
        const consultas = simularBase(t, baseCapacidad({ ocupados: 5, labActual: 2 }));
        const { status } = await pedir(`${url}/equipamientos/3`, "PUT", nuevo);
        assert.equal(status, 409);
        assert.equal(escribio(consultas), false);
    });

    it("PUT permite mover el equipo si queda lugar", async (t) => {
        simularBase(t, baseCapacidad({ ocupados: 4, labActual: 2 }));
        const { status } = await pedir(`${url}/equipamientos/3`, "PUT", nuevo);
        assert.equal(status, 200);
    });

    it("PUT permite editar un equipo que ya está en un laboratorio lleno", async (t) => {
        simularBase(t, baseCapacidad({ ocupados: 5, labActual: 1 }));
        const { status } = await pedir(`${url}/equipamientos/3`, "PUT", nuevo);
        assert.equal(status, 200);
    });

    it("PUT responde 404 si el equipo no existe aunque el laboratorio esté lleno", async (t) => {
        simularBase(t, baseCapacidad({ ocupados: 5, labActual: null }));
        const { status } = await pedir(`${url}/equipamientos/99`, "PUT", nuevo);
        assert.equal(status, 404);
    });
});

describe("Casos límite de equipamientos", () => {
    it("PUT pasa un equipo a mantenimiento", async (t) => {
        const consultas = simularBase(t, (sql, params) => {
            if (sql.includes("FROM laboratorios")) return [{ id: 1, capacidad: 30, ocupados: 3 }];
            if (sql.includes("UPDATE")) return [{ id: params[5], estado: params[3] }];
        });
        const { status, datos } = await pedir(`${url}/equipamientos/3`, "PUT", {
            ...nuevo,
            estado: "mantenimiento"
        });
        assert.equal(status, 200);
        assert.equal(datos.estado, "mantenimiento");
        assert.equal(consultas.at(-1).params[3], "mantenimiento");
    });

    for (const cuerpo of [undefined, {}, [], "null", '"texto"']) {
        it(`POST responde 400 con el cuerpo ${JSON.stringify(cuerpo)}`, async (t) => {
            const consultas = simularBase(t, () => []);
            const { status } = await pedir(`${url}/equipamientos`, "POST", cuerpo);
            assert.equal(status, 400);
            assert.equal(consultas.length, 0);
        });
    }

    for (const id of ["abc", "-1", "0", "1.5", "2147483648"]) {
        it(`GET, PUT y DELETE responden 400 con el id ${id}`, async (t) => {
            const consultas = simularBase(t, () => []);
            for (const [metodo, cuerpo] of [["GET"], ["PUT", nuevo], ["DELETE"]]) {
                const { status } = await pedir(`${url}/equipamientos/${id}`, metodo, cuerpo);
                assert.equal(status, 400, metodo);
            }
            assert.equal(consultas.length, 0);
        });
    }
});

describe("DELETE /equipamientos/:id", () => {
    it("elimina el equipamiento", async (t) => {
        simularBase(t, (sql) => {
            if (sql.includes("FROM reservas")) return [];
            if (sql.includes("DELETE")) return [{ id: 5 }];
        });
        const { status, datos } = await pedir(`${url}/equipamientos/5`, "DELETE");
        assert.equal(status, 200);
        assert.equal(datos.mensaje, "Equipamiento eliminado");
    });

    it("responde 409 si tiene reservas", async (t) => {
        const consultas = simularBase(t, (sql) => {
            if (sql.includes("FROM reservas")) return [{ id: 1 }];
        });
        const { status } = await pedir(`${url}/equipamientos/5`, "DELETE");
        assert.equal(status, 409);
        assert.equal(consultas.length, 1);
    });

    it("responde 409 si la base rechaza el borrado por clave foránea", async (t) => {
        simularBase(t, (sql) => {
            if (sql.includes("FROM reservas")) return [];
            const error = new Error("violates foreign key constraint");
            error.code = "23503";
            throw error;
        });
        const { status } = await pedir(`${url}/equipamientos/5`, "DELETE");
        assert.equal(status, 409);
    });

    it("responde 404 si no existe", async (t) => {
        simularBase(t, () => []);
        const { status } = await pedir(`${url}/equipamientos/99`, "DELETE");
        assert.equal(status, 404);
    });

    it("responde 400 si el id no es entero", async (t) => {
        simularBase(t, () => []);
        const { status } = await pedir(`${url}/equipamientos/0`, "DELETE");
        assert.equal(status, 400);
    });
});
