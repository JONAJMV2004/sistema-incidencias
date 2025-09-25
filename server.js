// server.js - Versión corregida sin errores
const express = require("express");
const cors = require("cors");
const path = require("path");
const { Pool } = require("pg");
const usuariosRoutes = require('./routes/usuarios');
const incidenciasRoutes = require('./routes/incidencias');

const app = express();
const PORT = process.env.PORT || 4000;

// Configuración de PostgreSQL
const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "incidencias_db", 
  password: "12345",
  port: 5432,
});

// Middlewares globales
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Middleware de logging
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.url}`);
  next();
});

// Importar y usar las rutas
app.use("/api/usuarios", usuariosRoutes);
app.use("/api/incidencias", incidenciasRoutes);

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

// Iniciar servidor
app.listen(PORT, () => {
  console.log('\n🎉 ================================');
  console.log(`🚀 Servidor iniciado en puerto ${PORT}`);
  console.log(`🌐 URL: http://localhost:${PORT}`);
  console.log('🎉 ================================\n');
  
  console.log('📋 Endpoints disponibles:');
  console.log('   🏠 GET  /              - Info del sistema');
  console.log('   ❤️  GET  /health        - Estado del servidor');
  console.log('   🔧 GET  /db-test       - Probar base de datos'); 
  console.log('   👤 POST /api/usuarios/login - Iniciar sesión');
  console.log('   👥 GET  /api/usuarios  - Listar usuarios');
  console.log('   📝 GET  /api/incidencias - Listar incidencias\n');
  
  console.log('💡 Visita http://localhost:4000 para ver la info del sistema');
  console.log('💡 Visita http://localhost:4000/db-test para probar la BD\n');
});

module.exports = app;