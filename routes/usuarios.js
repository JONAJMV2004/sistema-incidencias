const express = require("express");
const router = express.Router();
const { Pool } = require("pg");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

// Config DB
const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "incidencias_db",
  password: "12345",
  port: 5432,
});

// 📌 1. Registrar usuario
router.post("/register", async (req, res) => {
  const { nomina, nombre, correo, contraseña, rol } = req.body;

  try {
    // Validar datos requeridos
    if (!nomina || !nombre || !correo || !contraseña) {
      return res.status(400).json({ 
        success: false, 
        message: "Todos los campos son requeridos: nomina, nombre, correo, contraseña" 
      });
    }

    // Encriptar contraseña
    const hashedPassword = await bcrypt.hash(contraseña, 10);

    const query = `
      INSERT INTO usuarios (nomina, nombre, correo, contraseña, rol)
      VALUES ($1, $2, $3, $4, $5) RETURNING nomina, nombre, correo, rol, creado_en`;
    
    const values = [nomina, nombre, correo, hashedPassword, rol || 'usuario'];

    const result = await pool.query(query, values);
    res.json({ 
      success: true, 
      message: "Usuario registrado exitosamente",
      usuario: result.rows[0] 
    });

  } catch (err) {
    console.error("Error al registrar usuario:", err);
    
    // Manejar errores específicos
    if (err.code === '23505') { // Duplicate key error
      if (err.constraint === 'usuarios_pkey') {
        return res.status(400).json({ 
          success: false, 
          message: "La nómina ya está registrada" 
        });
      } else if (err.constraint === 'usuarios_correo_key') {
        return res.status(400).json({ 
          success: false, 
          message: "El correo ya está registrado" 
        });
      }
    }
    
    res.status(500).json({ 
      success: false, 
      message: "Error interno del servidor",
      error: err.message 
    });
  }
});

// 📌 2. Login usuario
router.post("/login", async (req, res) => {
    console.log('Datos recibidos:', req.body);
    const { nomina, password } = req.body;

    // Validación de campos
    if (!nomina || !password) {
        return res.status(400).json({
            success: false,
            message: 'Nómina y contraseña son requeridos'
        });
    }

    try {
        const result = await pool.query(
            'SELECT * FROM usuarios WHERE nomina = $1',
            [nomina]
        );

        console.log('Usuario encontrado:', result.rows[0] ? 'Sí' : 'No');

        if (result.rows.length === 0) {
            console.log('Usuario no encontrado');
            return res.status(401).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        const user = result.rows[0];
        
        // Verificar contraseña
        const validPassword = await bcrypt.compare(password, user.contraseña);
        console.log('Contraseña válida:', validPassword);

        if (!validPassword) {
            console.log('Contraseña incorrecta');
            return res.status(401).json({
                success: false,
                message: 'Contraseña incorrecta'
            });
        }

        // Generar token
        const token = jwt.sign(
            { nomina: user.nomina, rol: user.rol },
            'America_123$',
            { expiresIn: '8h' }
        );

        console.log('Login exitoso para:', user.nomina);
        
        res.json({
            success: true,
            token,
            user: {
                nomina: user.nomina,
                nombre: user.nombre,
                rol: user.rol
            }
        });
    } catch (err) {
        console.error('Error en login:', err);
        res.status(500).json({
            success: false,
            message: 'Error del servidor',
            error: err.message
        });
    }
});

// 📌 3. Obtener todos los usuarios (solo para admin)
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT nomina, nombre, correo, rol, creado_en FROM usuarios ORDER BY creado_en DESC"
    );
    
    res.json({ 
      success: true, 
      usuarios: result.rows 
    });

  } catch (err) {
    console.error("Error al obtener usuarios:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error interno del servidor",
      error: err.message 
    });
  }
});

// 📌 4. Obtener usuario por nómina
router.get("/:nomina", async (req, res) => {
  const { nomina } = req.params;

  try {
    const result = await pool.query(
      "SELECT nomina, nombre, correo, rol, creado_en FROM usuarios WHERE nomina = $1",
      [nomina]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Usuario no encontrado" 
      });
    }

    res.json({ 
      success: true, 
      usuario: result.rows[0] 
    });

  } catch (err) {
    console.error("Error al obtener usuario:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error interno del servidor",
      error: err.message 
    });
  }
});

// 📌 5. Actualizar usuario
router.put("/:nomina", async (req, res) => {
  const { nomina } = req.params;
  const { nombre, correo, rol } = req.body;

  try {
    const query = `
      UPDATE usuarios 
      SET nombre = $1, correo = $2, rol = $3
      WHERE nomina = $4 
      RETURNING nomina, nombre, correo, rol, creado_en`;
    
    const result = await pool.query(query, [nombre, correo, rol, nomina]);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Usuario no encontrado" 
      });
    }

    res.json({
      success: true,
      message: "Usuario actualizado exitosamente",
      usuario: result.rows[0]
    });
  } catch (err) {
    console.error("Error al actualizar usuario:", err);
    res.status(500).json({
      success: false,
      message: "Error interno del servidor",
      error: err.message
    });
  }
});

// 📌 6. Eliminar usuario
router.delete("/:nomina", async (req, res) => {
  const { nomina } = req.params;

  try {
    const result = await pool.query(
      "DELETE FROM usuarios WHERE nomina = $1 RETURNING nomina",
      [nomina]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Usuario no encontrado"
      });
    }

    res.json({
      success: true,
      message: "Usuario eliminado exitosamente"
    });
  } catch (err) {
    console.error("Error al eliminar usuario:", err);
    res.status(500).json({
      success: false,
      message: "Error interno del servidor",
      error: err.message
    });
  }
});

module.exports = router;