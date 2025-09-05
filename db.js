// db.js
import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',      // tu usuario de postgres
  host: 'localhost',
  database: 'incidencias_db', // nombre de tu base de datos
  password: '12345',   // contraseña de postgres
  port: 5432,                // puerto por defecto de PostgreSQL
});

export default pool;
