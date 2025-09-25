const pool = require('../config/database');

async function testConnection() {
    try {
        const client = await pool.connect();
        console.log('Conexión exitosa a PostgreSQL');
        await client.release();
    } catch (err) {
        console.error('Error de conexión:', err);
    } finally {
        await pool.end();
    }
}

testConnection();