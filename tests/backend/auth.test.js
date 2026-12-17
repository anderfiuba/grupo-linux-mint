

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
    iniciarServidor,
    pedir,
    simularBase
} from "./ayudante.js";

let servidor;
let url;

before(async () => {
    ({ servidor, url } = await iniciarServidor());
});

after(() => {
    servidor.close();
});

const credenciales = {
    usuario: "admin",
    password: "admin"
};

describe("POST /auth/login", () => {

    it("permite iniciar sesion con credenciales correctas", async (t) => {
        const consultas = simularBase(t, () => [
            { id: 1, usuario: "admin" }
        ]);

        const { status, datos } = await pedir(
            `${url}/auth/login`,
            "POST",
            credenciales
        );

        assert.equal(status, 200);
        assert.equal(datos.usuario.usuario, "admin");

        assert.deepEqual(
            consultas[0].params,
            ["admin", "admin"]
        );

        assert.equal(datos.usuario.password, undefined);
    });


    it("responde 401 si la contraseña es incorrecta", async (t) => {
        simularBase(t, () => []);

        const { status, datos } = await pedir(
            `${url}/auth/login`,
            "POST",
            {
                usuario: "admin",
                password: "incorrecta"
            }
        );

        assert.equal(status, 401);
        assert.ok(datos.error);
    });


    it("responde 401 si el usuario no existe", async (t) => {
        simularBase(t, () => []);

        const { status, datos } = await pedir(
            `${url}/auth/login`,
            "POST",
            {
                usuario: "inexistente",
                password: "admin"
            }
        );

        assert.equal(status, 401);
        assert.ok(datos.error);
    });


    it("responde 400 si faltan los campos obligatorios", async (t) => {
        const consultas = simularBase(t, () => []);

        const { status, datos } = await pedir(
            `${url}/auth/login`,
            "POST",
            {
                usuario: "",
                password: ""
            }
        );

        assert.equal(status, 400);
        assert.ok(datos.error);
        assert.equal(consultas.length, 0);
    });


    it("responde 500 si falla la base de datos", async (t) => {
        t.mock.method(console, "error", () => {});

        simularBase(t, () => {
            throw new Error("Sin conexión");
        });

        const { status, datos } = await pedir(
            `${url}/auth/login`,
            "POST",
            credenciales
        );

        assert.equal(status, 500);
        assert.ok(datos.error);
    });

});
