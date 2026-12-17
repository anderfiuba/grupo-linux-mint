
import express from "express";
import cors from "cors";
import pool from "./pool.js";
import equipamientosRouter from "./routes/equipamientos.js";
import reservasRouter from "./routes/reservas.js";
import authRouter from "./routes/auth.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/equipamientos", equipamientosRouter);
app.use("/reservas", reservasRouter);
app.use("/auth", authRouter);

app.get("/laboratorios", async (req, res) => {
    try {
        const resultado = await pool.query(
            "SELECT * FROM laboratorios ORDER BY id"
        );

        res.json(resultado.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Error al obtener laboratorios"
        });
    }
});


app.get("/laboratorios/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await pool.query(
            "SELECT * FROM laboratorios WHERE id = $1",
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                error: "Laboratorio no encontrado"
            });
        }

        res.json(resultado.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Error al consultar laboratorio"
        });
    }
});


app.post("/laboratorios", async (req, res) => {
    try {
        const {
            nombre,
            edificio,
            aula,
            capacidad,
            horario_apertura,
            horario_cierre
        } = req.body;

        const resultado = await pool.query(
            `INSERT INTO laboratorios
            (nombre, edificio, aula, capacidad,
             horario_apertura, horario_cierre)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *`,
            [
                nombre, edificio, aula, capacidad,
                horario_apertura, horario_cierre
            ]
        );

        res.status(201).json(resultado.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Error al crear laboratorio"
        });
    }
});


app.put("/laboratorios/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const {
            nombre,
            edificio,
            aula,
            capacidad,
            horario_apertura,
            horario_cierre
        } = req.body;

        const resultado = await pool.query(
            `UPDATE laboratorios
             SET nombre = $1,
                 edificio = $2,
                 aula = $3,
                 capacidad = $4,
                 horario_apertura = $5,
                 horario_cierre = $6
             WHERE id = $7
             RETURNING *`,
            [
                nombre, edificio, aula, capacidad,
                horario_apertura, horario_cierre, id
            ]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                error: "Laboratorio no encontrado"
            });
        }

        res.json(resultado.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Error al modificar laboratorio"
        });
    }
});


app.delete("/laboratorios/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await pool.query(
            "DELETE FROM laboratorios WHERE id = $1 RETURNING *",
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                error: "Laboratorio no encontrado"
            });
        }

        res.json({
            mensaje: "Laboratorio eliminado"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Error al eliminar laboratorio"
        });
    }
});

// Si el cuerpo no es un JSON válido, responder 400 en JSON en vez de una página de error.
app.use((error, req, res, next) => {
    if (error.type === "entity.parse.failed") {
        return res.status(400).json({
            error: "Datos inválidos",
            detalles: ["El cuerpo de la solicitud no es un JSON válido"]
        });
    }
    console.error(error);
    res.status(500).json({ error: "Error interno del servidor" });
});

// En los tests importamos app sin levantar el servidor.
if (process.env.NODE_ENV !== "test") {
    app.listen(3000, () => {
        console.log("Servidor funcionando en puerto 3000");
    });
}

export default app;

