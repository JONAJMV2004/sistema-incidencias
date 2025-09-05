const express = require("express");
const router = express.Router();
const { Pool } = require("pg");
const bcrypt = require("bcrypt"); // para encriptar contraseñas

// Config DB
const pool = new Pool({
  user: "postgres",       // tu usuario
  host: "localhost",      // host de la BD
  database: "incidencias_db",// tu base de datos
  password: "12345",       // tu contraseña
  port: 5432,             // puerto por defecto
});

// 📌 1. Registrar usuario
router.post("/register", async (req, res) => {
  const { usu_nomina, usu_nombre, usu_password, usu_rol } = req.body;

  try {
    // Encriptar contraseña
    const hashedPassword = await bcrypt.hash(usu_password, 10);

    const query = `
      INSERT INTO usuarios (usu_nomina, usu_nombre, usu_password, usu_rol)
      VALUES ($1, $2, $3, $4) RETURNING *`;
    const values = [usu_nomina, usu_nombre, hashedPassword, usu_rol];

    const result = await pool.query(query, values);
    res.json({ success: true, usuario: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 📌 2. Login usuario
router.post("/login", async (req, res) => {
  const { usu_nomina, usu_password } = req.body;

  try {
    const result = await pool.query(
      "SELECT * FROM usuarios WHERE usu_nomina = $1",
      [usu_nomina]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ success: false, message: "Usuario no encontrado" });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(usu_password, user.usu_password);

    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Contraseña incorrecta" });
    }

    res.json({ success: true, message: "Login exitoso", user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
