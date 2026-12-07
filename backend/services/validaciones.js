// Funciones puras de validación: reciben datos y devuelven una lista de errores.
// Si la lista está vacía, los datos son válidos.

export const ESTADOS_EQUIPAMIENTO = ["disponible", "mantenimiento"];
export const ESTADOS_RESERVA = ["pendiente", "confirmada", "cancelada"];

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGEX_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;
const REGEX_HORA = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

function validarTexto(errores, valor, campo, maximo, { opcional = false } = {}) {
    if (valor === undefined || valor === null) {
        if (!opcional) {
            errores.push(`${campo} es obligatorio`);
        }
        return;
    }
    if (typeof valor !== "string" || valor.trim() === "") {
        errores.push(`${campo} debe ser un texto no vacío`);
        return;
    }
    if (valor.length > maximo) {
        errores.push(`${campo} no puede superar ${maximo} caracteres`);
    }
}

// Máximo de una columna INTEGER de PostgreSQL. Con un número mayor, la consulta falla.
const MAXIMO_ID = 2147483647;

// Acepta números enteros positivos o textos con solo dígitos (como llegan en la URL).
export function parsearId(valor) {
    if (typeof valor === "number") {
        return Number.isInteger(valor) && valor > 0 && valor <= MAXIMO_ID ? valor : null;
    }
    if (typeof valor === "string" && /^\d+$/.test(valor)) {
        const numero = Number(valor);
        return numero > 0 && numero <= MAXIMO_ID ? numero : null;
    }
    return null;
}

export function esFechaValida(valor) {
    if (typeof valor !== "string") {
        return false;
    }
    const partes = REGEX_FECHA.exec(valor);
    if (!partes) {
        return false;
    }
    const anio = Number(partes[1]);
    const mes = Number(partes[2]);
    const dia = Number(partes[3]);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));
    return (
        fecha.getUTCFullYear() === anio &&
        fecha.getUTCMonth() === mes - 1 &&
        fecha.getUTCDate() === dia
    );
}

// Devuelve la fecha en formato YYYY-MM-DD según la hora local del servidor.
// No usamos toISOString() porque devuelve la fecha en UTC: en Argentina, desde
// las 21:00 ya daría el día siguiente.
export function fechaLocal(fecha = new Date()) {
    const anio = String(fecha.getFullYear()).padStart(4, "0");
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");
    return `${anio}-${mes}-${dia}`;
}

// Convierte "HH:MM" o "HH:MM:SS" a segundos desde medianoche. Devuelve null si no es válida.
export function horaEnSegundos(valor) {
    if (typeof valor !== "string") {
        return null;
    }
    const partes = REGEX_HORA.exec(valor);
    if (!partes) {
        return null;
    }
    return Number(partes[1]) * 3600 + Number(partes[2]) * 60 + Number(partes[3] ?? 0);
}

export function validarEquipamiento(datos) {
    const errores = [];
    if (!datos || typeof datos !== "object") {
        return ["El cuerpo de la solicitud debe ser un objeto JSON"];
    }

    validarTexto(errores, datos.nombre, "nombre", 100);
    validarTexto(errores, datos.tipo, "tipo", 50);
    validarTexto(errores, datos.marca, "marca", 100, { opcional: true });

    if (!ESTADOS_EQUIPAMIENTO.includes(datos.estado)) {
        errores.push(`estado debe ser uno de: ${ESTADOS_EQUIPAMIENTO.join(", ")}`);
    }

    if (parsearId(datos.laboratorio_id) === null) {
        errores.push("laboratorio_id debe ser un entero positivo");
    }

    return errores;
}

export function validarReserva(datos) {
    const errores = [];
    if (!datos || typeof datos !== "object") {
        return ["El cuerpo de la solicitud debe ser un objeto JSON"];
    }

    validarTexto(errores, datos.nombre_solicitante, "nombre_solicitante", 100);

    if (typeof datos.email !== "string" || !REGEX_EMAIL.test(datos.email)) {
        errores.push("email debe tener un formato válido");
    } else if (datos.email.length > 150) {
        errores.push("email no puede superar 150 caracteres");
    }

    if (!esFechaValida(datos.fecha)) {
        errores.push("fecha debe ser una fecha real con formato YYYY-MM-DD");
    }

    const inicio = horaEnSegundos(datos.hora_inicio);
    const fin = horaEnSegundos(datos.hora_fin);
    if (inicio === null) {
        errores.push("hora_inicio debe tener formato HH:MM o HH:MM:SS");
    }
    if (fin === null) {
        errores.push("hora_fin debe tener formato HH:MM o HH:MM:SS");
    }
    if (inicio !== null && fin !== null && fin <= inicio) {
        errores.push("hora_fin debe ser posterior a hora_inicio");
    }

    if (datos.estado !== undefined && !ESTADOS_RESERVA.includes(datos.estado)) {
        errores.push(`estado debe ser uno de: ${ESTADOS_RESERVA.join(", ")}`);
    }

    if (parsearId(datos.equipamiento_id) === null) {
        errores.push("equipamiento_id debe ser un entero positivo");
    }

    return errores;
}
