// config/database.js
const { Pool } = require('pg');

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'incidencias_db',
    password: '12345', // Asegúrate que esta sea tu contraseña
    port: 5432
});

pool.on('error', (err) => {
    console.error('Error inesperado del pool de postgres', err);
});

module.exports = pool;