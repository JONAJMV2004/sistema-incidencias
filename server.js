const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();
const PORT = 4000;

app.use(cors());
app.use(express.json());

// Configuración de PostgreSQL
const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "incidencias_db",
  password: "12345",
  port: 5432,
});

// Importar y usar las rutas
const usuariosRoutes = require("./routes/usuarios");
const incidenciasRoutes = require("./routes/incidencias");

app.use("/api/usuarios", usuariosRoutes);
app.use("/api/incidencias", incidenciasRoutes);

// Ruta de prueba
app.get("/", (req, res) => {
  res.json({ 
    message: "🚀 Servidor del Sistema de Incidencias funcionando correctamente",
    timestamp: new Date().toISOString(),
    endpoints: {
      usuarios: "/api/usuarios",
      incidencias: "/api/incidencias",
      test: "/db-test"
    }
  });
});

// Probar conexión a PostgreSQL
app.get("/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() as tiempo_actual");
    
    // Verificar tablas
    const tables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    
    res.json({ 
      success: true, 
      mensaje: "Conexión a base de datos exitosa",
      tiempo_actual: result.rows[0].tiempo_actual,
      tablas_disponibles: tables.rows.map(t => t.table_name)
    });
    
  } catch (err) {
    console.error("Error de conexión a la base de datos:", err);
    res.status(500).json({ 
      success: false, 
      error: err.message,
      codigo_error: err.code 
    });
  }
});

// Manejo de errores globales
app.use((err, req, res, next) => {
  console.error("Error no manejado:", err);
  res.status(500).json({
    success: false,
    message: "Error interno del servidor",
    error: process.env.NODE_ENV === 'development' ? err.message : 'Algo salió mal'
  });
});

// Middlewares
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🌟 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📋 Documentación de rutas:`);
  console.log(`   POST /api/usuarios/register - Registrar usuario`);
  console.log(`   POST /api/usuarios/login - Login usuario`);
  console.log(`   GET  /api/usuarios - Ver todos los usuarios`);
  console.log(`   POST /api/incidencias - Crear incidencia`);
  console.log(`   GET  /api/incidencias - Ver todas las incidencias`);
  console.log(`   GET  /db-test - Probar conexión DB`);
});

module.exports = app;