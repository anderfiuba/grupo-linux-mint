
import express from "express";
import cors from "cors";
import pool from "./pool.js";

const app = express();

app.use(cors());
app.use(express.json());

// Obtener todos los laboratorios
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

app.listen(3000, () => {
    console.log("Servidor funcionando en puerto 3000");
});
