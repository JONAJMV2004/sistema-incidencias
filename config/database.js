// config/database.js
const { Pool } = require('pg');

const pool = new Pool({
    user: 'postgres',          // Usuario por defecto de PostgreSQL
    host: 'localhost',         // Host local
    database: 'incidencias_db', // Nombre de la base de datos
    password: '12345',         // Tu contraseña de PostgreSQL
    port: 5432                 // Puerto por defecto
});

module.exports = pool;