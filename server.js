const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();
const PORT = 4000;

const usuariosRoutes = require("./routes/usuarios");
app.use("/api/usuarios", usuariosRoutes);

// Middlewares
app.use(cors());
app.use(express.json());

// Configuración de PostgreSQL
const pool = new Pool({
  user: "postgres",       // tu usuario
  host: "localhost",      // host de la BD
  database: "incidencias_db",// tu base de datos
  password: "12345",       // tu contraseña
  port: 5432,             // puerto por defecto
});

// Ruta de prueba
app.get("/", (req, res) => {
  res.send("Servidor funcionando ");
});

// Probar conexión a PostgreSQL
app.get("/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({ success: true, time: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
