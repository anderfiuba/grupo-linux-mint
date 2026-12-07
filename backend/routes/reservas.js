import { Router } from "express";
import pool from "../pool.js";
import {
    esFechaValida,
    fechaLocal,
    horaEnSegundos,
    parsearId,
    validarReserva
} from "../services/validaciones.js";

const router = Router();

function idInvalido(res) {
    return res.status(400).json({
        error: "Id inválido",
        detalles: ["El id debe ser un entero positivo"]
    });
}

// Las fechas YYYY-MM-DD se pueden comparar como texto porque van de mayor a menor unidad.
function esFechaPasada(fecha) {
    return fecha < fechaLocal();
}

function fechaPasada(res) {
    return res.status(400).json({
        error: "No se puede reservar en una fecha pasada",
        detalles: ["fecha debe ser hoy o posterior"]
    });
}

function cambiaFechaUHorario(anterior, nueva) {
    return (
        anterior.fecha !== nueva.fecha ||
        horaEnSegundos(anterior.hora_inicio) !== horaEnSegundos(nueva.hora_inicio) ||
        horaEnSegundos(anterior.hora_fin) !== horaEnSegundos(nueva.hora_fin)
    );
}

// Revisa las reglas que necesitan la base de datos.
// Devuelve { status, cuerpo } si hay un problema, o null si todo está bien.
async function verificarReglas(reserva, idExcluido = null) {
    const equipo = await pool.query(
        `SELECT e.id, e.estado, l.horario_apertura, l.horario_cierre
         FROM equipamientos e
         JOIN laboratorios l ON l.id = e.laboratorio_id
         WHERE e.id = $1`,
        [reserva.equipamiento_id]
    );

    if (equipo.rows.length === 0) {
        return { status: 400, cuerpo: { error: "El equipamiento indicado no existe" } };
    }

    const { estado, horario_apertura, horario_cierre } = equipo.rows[0];

    // Una reserva cancelada no ocupa el equipo, así que no se bloquea.
    if (reserva.estado === "cancelada") {
        return null;
    }

    if (estado === "mantenimiento") {
        return {
            status: 409,
            cuerpo: { error: "El equipamiento está en mantenimiento y no se puede reservar" }
        };
    }

    const inicio = horaEnSegundos(reserva.hora_inicio);
    const fin = horaEnSegundos(reserva.hora_fin);
    const apertura = horaEnSegundos(horario_apertura);
    const cierre = horaEnSegundos(horario_cierre);

    if (inicio < apertura || fin > cierre) {
        return {
            status: 400,
            cuerpo: {
                error: "La reserva está fuera del horario del laboratorio",
                detalles: [`El laboratorio abre de ${horario_apertura} a ${horario_cierre}`]
            }
        };
    }

    // Dos reservas se superponen si una empieza antes de que termine la otra y viceversa.
    const superpuestas = await pool.query(
        `SELECT id, hora_inicio, hora_fin
         FROM reservas
         WHERE equipamiento_id = $1
           AND fecha = $2
           AND estado <> 'cancelada'
           AND hora_inicio < $4
           AND hora_fin > $3
           AND ($5::int IS NULL OR id <> $5)
         LIMIT 1`,
        [
            reserva.equipamiento_id,
            reserva.fecha,
            reserva.hora_inicio,
            reserva.hora_fin,
            idExcluido
        ]
    );

    if (superpuestas.rows.length > 0) {
        const otra = superpuestas.rows[0];
        return {
            status: 409,
            cuerpo: {
                error: "El equipamiento ya está reservado en ese horario",
                detalles: [`Se superpone con la reserva ${otra.id} (${otra.hora_inicio} - ${otra.hora_fin})`]
            }
        };
    }

    return null;
}

function normalizarReserva(datos) {
    return {
        nombre_solicitante: datos.nombre_solicitante.trim(),
        email: datos.email.trim(),
        fecha: datos.fecha,
        hora_inicio: datos.hora_inicio,
        hora_fin: datos.hora_fin,
        estado: datos.estado ?? "pendiente",
        equipamiento_id: parsearId(datos.equipamiento_id)
    };
}

router.get("/", async (req, res) => {
    try {
        const { equipamiento_id, fecha } = req.query;
        const condiciones = [];
        const parametros = [];
        const errores = [];

        if (equipamiento_id !== undefined) {
            const id = parsearId(equipamiento_id);
            if (id === null) {
                errores.push("equipamiento_id debe ser un entero positivo");
            } else {
                parametros.push(id);
                condiciones.push(`equipamiento_id = $${parametros.length}`);
            }
        }

        if (fecha !== undefined) {
            if (!esFechaValida(fecha)) {
                errores.push("fecha debe ser una fecha real con formato YYYY-MM-DD");
            } else {
                parametros.push(fecha);
                condiciones.push(`fecha = $${parametros.length}`);
            }
        }

        if (errores.length > 0) {
            return res.status(400).json({ error: "Filtro inválido", detalles: errores });
        }

        const where = condiciones.length > 0 ? `WHERE ${condiciones.join(" AND ")}` : "";
        const resultado = await pool.query(
            `SELECT * FROM reservas ${where} ORDER BY fecha, hora_inicio, id`,
            parametros
        );
        res.json(resultado.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al obtener reservas" });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const id = parsearId(req.params.id);
        if (id === null) {
            return idInvalido(res);
        }

        const resultado = await pool.query(
            "SELECT * FROM reservas WHERE id = $1",
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: "Reserva no encontrada" });
        }

        res.json(resultado.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al consultar reserva" });
    }
});

router.post("/", async (req, res) => {
    try {
        const datos = req.body ?? {};
        const errores = validarReserva(datos);
        if (errores.length > 0) {
            return res.status(400).json({ error: "Datos inválidos", detalles: errores });
        }

        const reserva = normalizarReserva(datos);
        if (esFechaPasada(reserva.fecha)) {
            return fechaPasada(res);
        }

        const problema = await verificarReglas(reserva);
        if (problema) {
            return res.status(problema.status).json(problema.cuerpo);
        }

        const resultado = await pool.query(
            `INSERT INTO reservas
             (nombre_solicitante, email, fecha, hora_inicio, hora_fin, estado, equipamiento_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
                reserva.nombre_solicitante,
                reserva.email,
                reserva.fecha,
                reserva.hora_inicio,
                reserva.hora_fin,
                reserva.estado,
                reserva.equipamiento_id
            ]
        );

        res.status(201).json(resultado.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al crear reserva" });
    }
});

router.put("/:id", async (req, res) => {
    try {
        const id = parsearId(req.params.id);
        if (id === null) {
            return idInvalido(res);
        }

        const datos = req.body ?? {};
        const errores = validarReserva(datos);
        if (errores.length > 0) {
            return res.status(400).json({ error: "Datos inválidos", detalles: errores });
        }

        // to_char devuelve la fecha como texto, así no depende de la zona horaria.
        const existente = await pool.query(
            `SELECT id, to_char(fecha, 'YYYY-MM-DD') AS fecha, hora_inicio, hora_fin
             FROM reservas
             WHERE id = $1`,
            [id]
        );
        if (existente.rows.length === 0) {
            return res.status(404).json({ error: "Reserva no encontrada" });
        }

        const reserva = normalizarReserva(datos);

        // Si no cambia la fecha ni el horario, se puede editar una reserva vieja
        // (por ejemplo, para cancelarla).
        if (cambiaFechaUHorario(existente.rows[0], reserva) && esFechaPasada(reserva.fecha)) {
            return fechaPasada(res);
        }

        const problema = await verificarReglas(reserva, id);
        if (problema) {
            return res.status(problema.status).json(problema.cuerpo);
        }

        const resultado = await pool.query(
            `UPDATE reservas
             SET nombre_solicitante = $1,
                 email = $2,
                 fecha = $3,
                 hora_inicio = $4,
                 hora_fin = $5,
                 estado = $6,
                 equipamiento_id = $7
             WHERE id = $8
             RETURNING *`,
            [
                reserva.nombre_solicitante,
                reserva.email,
                reserva.fecha,
                reserva.hora_inicio,
                reserva.hora_fin,
                reserva.estado,
                reserva.equipamiento_id,
                id
            ]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: "Reserva no encontrada" });
        }

        res.json(resultado.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al modificar reserva" });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const id = parsearId(req.params.id);
        if (id === null) {
            return idInvalido(res);
        }

        const resultado = await pool.query(
            "DELETE FROM reservas WHERE id = $1 RETURNING *",
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: "Reserva no encontrada" });
        }

        res.json({ mensaje: "Reserva eliminada" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al eliminar reserva" });
    }
});

export default router;
