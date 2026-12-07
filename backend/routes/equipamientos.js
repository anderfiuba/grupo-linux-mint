import { Router } from "express";
import pool from "../pool.js";
import { parsearId, validarEquipamiento } from "../services/validaciones.js";

const router = Router();

function idInvalido(res) {
    return res.status(400).json({
        error: "Id inválido",
        detalles: ["El id debe ser un entero positivo"]
    });
}

// Devuelve el laboratorio con su capacidad y cuántos equipamientos tiene, o undefined si no existe.
async function buscarLaboratorio(id) {
    const resultado = await pool.query(
        `SELECT l.id, l.capacidad,
                (SELECT COUNT(*)::int
                 FROM equipamientos e
                 WHERE e.laboratorio_id = l.id) AS ocupados
         FROM laboratorios l
         WHERE l.id = $1`,
        [id]
    );
    return resultado.rows[0];
}

function estaLleno(laboratorio) {
    return laboratorio.ocupados >= laboratorio.capacidad;
}

function laboratorioLleno(res, { ocupados, capacidad }) {
    return res.status(409).json({
        error: "El laboratorio ya alcanzó su capacidad de equipamientos",
        detalles: [`Tiene ${ocupados} equipamientos y su capacidad es ${capacidad}`]
    });
}

router.get("/", async (req, res) => {
    try {
        const { laboratorio_id } = req.query;

        if (laboratorio_id === undefined) {
            const resultado = await pool.query(
                "SELECT * FROM equipamientos ORDER BY id"
            );
            return res.json(resultado.rows);
        }

        const laboratorioId = parsearId(laboratorio_id);
        if (laboratorioId === null) {
            return res.status(400).json({
                error: "Filtro inválido",
                detalles: ["laboratorio_id debe ser un entero positivo"]
            });
        }

        const resultado = await pool.query(
            "SELECT * FROM equipamientos WHERE laboratorio_id = $1 ORDER BY id",
            [laboratorioId]
        );
        res.json(resultado.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al obtener equipamientos" });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const id = parsearId(req.params.id);
        if (id === null) {
            return idInvalido(res);
        }

        const resultado = await pool.query(
            "SELECT * FROM equipamientos WHERE id = $1",
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: "Equipamiento no encontrado" });
        }

        res.json(resultado.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al consultar equipamiento" });
    }
});

router.post("/", async (req, res) => {
    try {
        const datos = req.body ?? {};
        const errores = validarEquipamiento(datos);
        if (errores.length > 0) {
            return res.status(400).json({ error: "Datos inválidos", detalles: errores });
        }

        const laboratorioId = parsearId(datos.laboratorio_id);
        const laboratorio = await buscarLaboratorio(laboratorioId);
        if (!laboratorio) {
            return res.status(400).json({ error: "El laboratorio indicado no existe" });
        }
        if (estaLleno(laboratorio)) {
            return laboratorioLleno(res, laboratorio);
        }

        const resultado = await pool.query(
            `INSERT INTO equipamientos
             (nombre, tipo, marca, estado, laboratorio_id)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [
                datos.nombre.trim(),
                datos.tipo.trim(),
                datos.marca?.trim() ?? null,
                datos.estado,
                laboratorioId
            ]
        );

        res.status(201).json(resultado.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al crear equipamiento" });
    }
});

router.put("/:id", async (req, res) => {
    try {
        const id = parsearId(req.params.id);
        if (id === null) {
            return idInvalido(res);
        }

        const datos = req.body ?? {};
        const errores = validarEquipamiento(datos);
        if (errores.length > 0) {
            return res.status(400).json({ error: "Datos inválidos", detalles: errores });
        }

        const laboratorioId = parsearId(datos.laboratorio_id);
        const laboratorio = await buscarLaboratorio(laboratorioId);
        if (!laboratorio) {
            return res.status(400).json({ error: "El laboratorio indicado no existe" });
        }

        // Un laboratorio lleno no recibe equipos nuevos, pero los que ya están se pueden editar.
        if (estaLleno(laboratorio)) {
            const actual = await pool.query(
                "SELECT laboratorio_id FROM equipamientos WHERE id = $1",
                [id]
            );
            if (actual.rows.length === 0) {
                return res.status(404).json({ error: "Equipamiento no encontrado" });
            }
            if (actual.rows[0].laboratorio_id !== laboratorioId) {
                return laboratorioLleno(res, laboratorio);
            }
        }

        const resultado = await pool.query(
            `UPDATE equipamientos
             SET nombre = $1,
                 tipo = $2,
                 marca = $3,
                 estado = $4,
                 laboratorio_id = $5
             WHERE id = $6
             RETURNING *`,
            [
                datos.nombre.trim(),
                datos.tipo.trim(),
                datos.marca?.trim() ?? null,
                datos.estado,
                laboratorioId,
                id
            ]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: "Equipamiento no encontrado" });
        }

        res.json(resultado.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al modificar equipamiento" });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const id = parsearId(req.params.id);
        if (id === null) {
            return idInvalido(res);
        }

        const reservas = await pool.query(
            "SELECT id FROM reservas WHERE equipamiento_id = $1 LIMIT 1",
            [id]
        );
        if (reservas.rows.length > 0) {
            return res.status(409).json({
                error: "No se puede eliminar: el equipamiento tiene reservas asociadas"
            });
        }

        const resultado = await pool.query(
            "DELETE FROM equipamientos WHERE id = $1 RETURNING *",
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: "Equipamiento no encontrado" });
        }

        res.json({ mensaje: "Equipamiento eliminado" });
    } catch (error) {
        // 23503: violación de clave foránea (por si se creó una reserva entre medio).
        if (error.code === "23503") {
            return res.status(409).json({
                error: "No se puede eliminar: el equipamiento tiene reservas asociadas"
            });
        }
        console.error(error);
        res.status(500).json({ error: "Error al eliminar equipamiento" });
    }
});

export default router;
