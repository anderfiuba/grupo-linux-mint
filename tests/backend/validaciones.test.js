import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
    esFechaValida,
    fechaLocal,
    horaEnSegundos,
    parsearId,
    validarEquipamiento,
    validarReserva
} from "../../backend/services/validaciones.js";

const equipamientoValido = {
    nombre: "Proyector A",
    tipo: "Proyector",
    marca: "Epson",
    estado: "disponible",
    laboratorio_id: 1
};

const reservaValida = {
    nombre_solicitante: "Ana Pérez",
    email: "ana@example.com",
    fecha: "2026-11-23",
    hora_inicio: "09:00",
    hora_fin: "11:00",
    equipamiento_id: 1
};

describe("parsearId", () => {
    it("acepta enteros positivos como número o texto", () => {
        assert.equal(parsearId(5), 5);
        assert.equal(parsearId("12"), 12);
    });

    it("rechaza cero, negativos, decimales y texto", () => {
        for (const valor of [0, -1, 1.5, "abc", "1.5", "-3", "", null, undefined]) {
            assert.equal(parsearId(valor), null, `debería rechazar ${valor}`);
        }
    });
});

describe("parsearId con números muy grandes", () => {
    it("acepta hasta el máximo de INTEGER y rechaza lo que lo supera", () => {
        assert.equal(parsearId("2147483647"), 2147483647);
        assert.equal(parsearId("2147483648"), null);
        assert.equal(parsearId(2147483648), null);
    });
});

describe("esFechaValida", () => {
    it("acepta fechas reales", () => {
        assert.equal(esFechaValida("2026-11-23"), true);
        assert.equal(esFechaValida("2028-02-29"), true);
    });

    it("rechaza fechas inexistentes o mal formateadas", () => {
        for (const valor of ["2026-02-30", "2026-13-01", "23/11/2026", "2026-1-5", 20261123]) {
            assert.equal(esFechaValida(valor), false, `debería rechazar ${valor}`);
        }
    });
});

describe("fechaLocal", () => {
    it("usa el día local aunque sea tarde a la noche", () => {
        assert.equal(fechaLocal(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
        assert.equal(fechaLocal(new Date(2026, 0, 5, 0, 0)), "2026-01-05");
    });
});

describe("horaEnSegundos", () => {
    it("convierte HH:MM y HH:MM:SS", () => {
        assert.equal(horaEnSegundos("09:30"), 9 * 3600 + 30 * 60);
        assert.equal(horaEnSegundos("09:30:15"), 9 * 3600 + 30 * 60 + 15);
    });

    it("rechaza horas inválidas", () => {
        for (const valor of ["24:00", "9:00", "09:60", "hola", null]) {
            assert.equal(horaEnSegundos(valor), null, `debería rechazar ${valor}`);
        }
    });
});

describe("validarEquipamiento", () => {
    it("no devuelve errores con datos válidos", () => {
        assert.deepEqual(validarEquipamiento(equipamientoValido), []);
    });

    it("permite omitir la marca", () => {
        const { marca, ...sinMarca } = equipamientoValido;
        assert.deepEqual(validarEquipamiento(sinMarca), []);
    });

    it("exige nombre, tipo, estado y laboratorio_id", () => {
        const errores = validarEquipamiento({});
        assert.equal(errores.length, 4);
    });

    it("rechaza textos vacíos o demasiado largos", () => {
        const errores = validarEquipamiento({
            ...equipamientoValido,
            nombre: "   ",
            tipo: "x".repeat(51),
            marca: "y".repeat(101)
        });
        assert.equal(errores.length, 3);
    });

    it("rechaza un estado desconocido", () => {
        const errores = validarEquipamiento({ ...equipamientoValido, estado: "roto" });
        assert.match(errores[0], /estado/);
    });

    it("rechaza un laboratorio_id que no es entero positivo", () => {
        const errores = validarEquipamiento({ ...equipamientoValido, laboratorio_id: -2 });
        assert.match(errores[0], /laboratorio_id/);
    });

    it("rechaza un cuerpo que no es objeto", () => {
        assert.equal(validarEquipamiento(null).length, 1);
    });
});

describe("Largo máximo de los textos", () => {
    const email = (largo) => `${"a".repeat(largo - 7)}@ex.com`;
    const casos = [
        ["nombre", 100, validarEquipamiento, equipamientoValido],
        ["tipo", 50, validarEquipamiento, equipamientoValido],
        ["marca", 100, validarEquipamiento, equipamientoValido],
        ["nombre_solicitante", 100, validarReserva, reservaValida],
        ["email", 150, validarReserva, reservaValida]
    ];
    for (const [campo, maximo, validar, valido] of casos) {
        it(`${campo} acepta ${maximo} caracteres y rechaza ${maximo + 1}`, () => {
            const texto = (largo) => (campo === "email" ? email(largo) : "x".repeat(largo));
            assert.deepEqual(validar({ ...valido, [campo]: texto(maximo) }), []);
            assert.equal(validar({ ...valido, [campo]: texto(maximo + 1) }).length, 1);
        });
    }
});

describe("validarReserva", () => {
    it("no devuelve errores con datos válidos", () => {
        assert.deepEqual(validarReserva(reservaValida), []);
        assert.deepEqual(
            validarReserva({ ...reservaValida, hora_inicio: "09:00:00", estado: "confirmada" }),
            []
        );
    });

    it("exige todos los campos obligatorios", () => {
        const errores = validarReserva({});
        assert.equal(errores.length, 6);
    });

    it("rechaza un email mal formado o muy largo", () => {
        assert.match(validarReserva({ ...reservaValida, email: "ana@" })[0], /email/);
        const largo = `${"a".repeat(145)}@ex.com`;
        assert.match(validarReserva({ ...reservaValida, email: largo })[0], /150/);
    });

    it("rechaza una fecha inexistente", () => {
        assert.match(validarReserva({ ...reservaValida, fecha: "2026-02-30" })[0], /fecha/);
    });

    it("rechaza horas mal formateadas", () => {
        const errores = validarReserva({ ...reservaValida, hora_inicio: "9", hora_fin: "25:00" });
        assert.equal(errores.length, 2);
    });

    it("exige que hora_fin sea posterior a hora_inicio", () => {
        const errores = validarReserva({ ...reservaValida, hora_inicio: "11:00", hora_fin: "11:00" });
        assert.match(errores[0], /posterior/);
    });

    it("rechaza un estado desconocido", () => {
        assert.match(validarReserva({ ...reservaValida, estado: "aprobada" })[0], /estado/);
    });

    it("rechaza un equipamiento_id inválido", () => {
        assert.match(validarReserva({ ...reservaValida, equipamiento_id: "abc" })[0], /equipamiento_id/);
    });
});
