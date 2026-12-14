
import { Router } from "express";
import pool from "../pool.js";

const router = Router();

router.post("/login", async (req, res) => {
    try {
        const { usuario, password } = req.body;

        if (!usuario || !password) {
            return res.status(400).json({
                error: "Completá todos los campos"
            });
        }

        const resultado = await pool.query(
            `SELECT id, usuario FROM usuarios
             WHERE usuario = $1 AND password = $2`,
            [usuario, password]
        );

        if (resultado.rows.length === 0) {
            return res.status(401).json({
                error: "Usuario o contraseña incorrectos"
            });
        }

        res.status(200).json({
            mensaje: "Inicio de sesión exitoso",
            usuario: resultado.rows[0]
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: "Error al iniciar sesión"
        });
    }
});

export default router;
