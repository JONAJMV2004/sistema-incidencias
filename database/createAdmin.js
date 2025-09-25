const pool = require('../config/database');
const bcrypt = require('bcrypt');

async function createAdmin() {
    try {
        // Crear admin
        const hashedPassword = await bcrypt.hash('admin123', 10);
        const query = `
            INSERT INTO usuarios (nomina, nombre, correo, contraseña, rol)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (nomina) DO NOTHING
            RETURNING nomina, nombre, correo, rol`;
            
        const values = [
            'ADMIN001',
            'Administrador',
            'admin@sistema.com',
            hashedPassword,
            'admin'
        ];

        const result = await pool.query(query, values);
        console.log('Admin creado:', result.rows[0]);
    } catch (err) {
        console.error('Error:', err);
    } finally {
        pool.end();
    }
}

createAdmin();