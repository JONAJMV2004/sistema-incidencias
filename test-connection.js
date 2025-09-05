// test-connection.js
// Crear este archivo en la carpeta backend para probar la conexión

const { Pool } = require('pg');

const pool = new Pool({
     user: "postgres",       // tu usuario
     host: "localhost",      // host de la BD
     database: "incidencias_db",// tu base de datos
     password: "12345",       // tu contraseña
     port: 5432,
});

async function testConnection() {
    try {
        console.log('🔍 Intentando conectar a PostgreSQL...');
        
        // Prueba básica de conexión
        const client = await pool.connect();
        console.log('✅ ¡Conexión exitosa!');
        
        // Ejecutar una consulta simple
        const result = await client.query('SELECT NOW() as current_time, version() as postgres_version');
        console.log('⏰ Hora actual:', result.rows[0].current_time);
        console.log('📦 Versión PostgreSQL:', result.rows[0].postgres_version);
        
        // Verificar bases de datos existentes
        const databases = await client.query('SELECT datname FROM pg_database WHERE datistemplate = false');
        console.log('🗄️ Bases de datos disponibles:');
        databases.rows.forEach(db => console.log(`   - ${db.datname}`));
        
        client.release();
        
        // Intentar conectar a nuestra base de datos específica
        console.log('\n🔍 Probando conexión a incidencias_db...');
        const poolIncidencias = new Pool({
            user: "postgres",       // tu usuario
            host: "localhost",      // host de la BD
            database: "incidencias_db",// tu base de datos
            password: "12345",       // tu contraseña
            port: 5432,
        });
        
        const clientIncidencias = await poolIncidencias.connect();
        console.log('✅ ¡Conexión a incidencias_db exitosa!');
        
        // Verificar tablas en nuestra base de datos
        const tables = await clientIncidencias.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name
        `);
        
        console.log('📋 Tablas en incidencias_db:');
        if (tables.rows.length === 0) {
            console.log('   ⚠️ No hay tablas. Necesitas ejecutar el script schema.sql');
        } else {
            tables.rows.forEach(table => console.log(`   - ${table.table_name}`));
        }
        
        clientIncidencias.release();
        await poolIncidencias.end();
        
    } catch (error) {
        console.error('❌ Error de conexión:');
        console.error('Tipo:', error.code);
        console.error('Mensaje:', error.message);
        
        // Ayuda específica según el error
        if (error.code === 'ECONNREFUSED') {
            console.log('\n💡 Soluciones posibles:');
            console.log('1. PostgreSQL no está corriendo');
            console.log('2. Verificar que esté en el puerto 5432');
            console.log('3. Reiniciar el servicio PostgreSQL');
        } else if (error.code === '28P01') {
            console.log('\n💡 Error de autenticación:');
            console.log('1. Verificar usuario y contraseña');
            console.log('2. El usuario puede estar mal escrito');
        } else if (error.code === '3D000') {
            console.log('\n💡 Base de datos no existe:');
            console.log('1. Crear la base de datos primero');
            console.log('2. Verificar el nombre de la base de datos');
        }
    } finally {
        await pool.end();
        console.log('\n🔌 Conexión cerrada');
    }
}

// Ejecutar la prueba
testConnection();