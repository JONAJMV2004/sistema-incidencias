// server.js - Versión corregida sin errores
const express = require("express");
const cors = require("cors");
const path = require("path");

// Importar rutas
const usuariosRoutes = require('./routes/usuarios');
const incidenciasRoutes = require('./routes/incidencias');
const reportesRoutes = require('./routes/reportes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Rutas
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/incidencias', incidenciasRoutes);
app.use('/api/reportes', reportesRoutes);

// Ruta de prueba
app.get('/test', (req, res) => {
    res.json({ message: 'Server is running' });
});

// Ruta de bienvenida
app.get("/", (req, res) => {
  res.json({ 
    success: true,
    message: "🚀 Sistema de Incidencias funcionando correctamente",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    endpoints: {
      usuarios: {
        login: "POST /api/usuarios/login",
        register: "POST /api/usuarios/register", 
        list: "GET /api/usuarios",
        profile: "GET /api/usuarios/:id"
      },
      incidencias: {
        create: "POST /api/incidencias",
        list: "GET /api/incidencias",
        detail: "GET /api/incidencias/:id"
      },
      reportes: {
        create: "POST /api/reportes",
        list: "GET /api/reportes",
        detail: "GET /api/reportes/:id"
      },
      system: {
        health: "GET /health",
        dbTest: "GET /db-test"
      }
    }
  });
});

// Ruta de salud del sistema
app.get("/health", (req, res) => {
  res.json({
    success: true,
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage()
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
      mensaje: "✅ Conexión a base de datos exitosa",
      tiempo_actual: result.rows[0].tiempo_actual,
      tablas_disponibles: tables.rows.map(t => t.table_name),
      total_tablas: tables.rows.length
    });
    
  } catch (err) {
    console.error("❌ Error de conexión a la base de datos:", err);
    res.status(500).json({ 
      success: false, 
      error: err.message,
      codigo_error: err.code 
    });
  }
});

// ✅ MANEJO DE RUTAS NO ENCONTRADAS (CORREGIDO)
app.all('/*path', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint no encontrado',
    requested_url: req.originalUrl,
    method: req.method,
    available_endpoints: [
      'GET /',
      'GET /health',
      'GET /db-test',
      'POST /api/usuarios/login',
      'GET /api/usuarios',
      'GET /api/incidencias'
    ]
  });
});


// Manejo de errores globales
app.use((err, req, res, next) => {
  console.error("💥 Error no manejado:", err.message);
  
  res.status(err.status || 500).json({
    success: false,
    message: "Error interno del servidor", 
    error_id: Date.now(),
    ...(process.env.NODE_ENV === 'development' && {
      error_details: err.message,
      stack: err.stack
    })
  });
});

// Manejo de cierre graceful
process.on('SIGTERM', () => {
  console.log('🛑 Cerrando servidor...');
  pool.end(() => {
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('🛑 Cerrando servidor...');
  pool.end(() => {
    process.exit(0);
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en puerto ${PORT}`);
});