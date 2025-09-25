const express = require("express");
const router = express.Router();
const { Pool } = require("pg");
const PDFDocument = require('pdfkit');
const fs = require('fs');

// Config DB
const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "incidencias_db",
  password: "12345",
  port: 5432,
});

// 📌 1. Crear nueva incidencia
router.post("/", async (req, res) => {
  const { usuario_nomina, descripcion, prioridad } = req.body;

  try {
    // Validar datos requeridos
    if (!usuario_nomina || !descripcion) {
      return res.status(400).json({ 
        success: false, 
        message: "Usuario nómina y descripción son requeridos" 
      });
    }

    // Verificar que el usuario existe
    const userCheck = await pool.query(
      "SELECT nomina FROM usuarios WHERE nomina = $1",
      [usuario_nomina]
    );

    if (userCheck.rows.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: "El usuario no existe" 
      });
    }

    const query = `
      INSERT INTO incidencias (usuario_nomina, descripcion, prioridad)
      VALUES ($1, $2, $3) 
      RETURNING *`;
    
    const values = [usuario_nomina, descripcion, prioridad || 'bajo'];

    const result = await pool.query(query, values);
    res.status(201).json({ 
      success: true, 
      message: "Incidencia creada exitosamente",
      incidencia: result.rows[0] 
    });

  } catch (err) {
    console.error("Error al crear incidencia:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error interno del servidor",
      error: err.message 
    });
  }
});

// 📌 2. Obtener todas las incidencias
router.get("/", async (req, res) => {
  try {
    const query = `
      SELECT 
        i.*,
        u.nombre as usuario_nombre,
        u.correo as usuario_correo
      FROM incidencias i
      JOIN usuarios u ON i.usuario_nomina = u.nomina
      ORDER BY i.fecha_inicio DESC`;

    const result = await pool.query(query);
    
    res.json({ 
      success: true, 
      incidencias: result.rows 
    });

  } catch (err) {
    console.error("Error al obtener incidencias:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error interno del servidor",
      error: err.message 
    });
  }
});

// 📌 3. Obtener incidencias por usuario
router.get("/usuario/:nomina", async (req, res) => {
  const { nomina } = req.params;

  try {
    const query = `
      SELECT 
        i.*,
        u.nombre as usuario_nombre,
        u.correo as usuario_correo
      FROM incidencias i
      JOIN usuarios u ON i.usuario_nomina = u.nomina
      WHERE i.usuario_nomina = $1
      ORDER BY i.fecha_inicio DESC`;

    const result = await pool.query(query, [nomina]);
    
    res.json({ 
      success: true, 
      incidencias: result.rows 
    });

  } catch (err) {
    console.error("Error al obtener incidencias del usuario:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error interno del servidor",
      error: err.message 
    });
  }
});

// 📌 4. Obtener incidencia específica
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const query = `
      SELECT 
        i.*,
        u.nombre as usuario_nombre,
        u.correo as usuario_correo
      FROM incidencias i
      JOIN usuarios u ON i.usuario_nomina = u.nomina
      WHERE i.id = $1`;

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Incidencia no encontrada" 
      });
    }

    res.json({ 
      success: true, 
      incidencia: result.rows[0] 
    });

  } catch (err) {
    console.error("Error al obtener incidencia:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error interno del servidor",
      error: err.message 
    });
  }
});

// 📌 5. Actualizar estatus de incidencia
router.patch("/:id/estatus", async (req, res) => {
  const { id } = req.params;
  const { estatus, fecha_fin } = req.body;

  try {
    // Validar estatus
    const validEstatus = ['abierta', 'en proceso', 'resuelta'];
    if (!validEstatus.includes(estatus)) {
      return res.status(400).json({ 
        success: false, 
        message: "Estatus debe ser: abierta, en proceso, o resuelta" 
      });
    }

    let query, values;
    
    if (estatus === 'resuelta' && !fecha_fin) {
      // Si se marca como resuelta y no se proporciona fecha_fin, usar NOW()
      query = `
        UPDATE incidencias 
        SET estatus = $1, fecha_fin = NOW()
        WHERE id = $2 
        RETURNING *`;
      values = [estatus, id];
    } else {
      query = `
        UPDATE incidencias 
        SET estatus = $1, fecha_fin = $2
        WHERE id = $3 
        RETURNING *`;
      values = [estatus, fecha_fin, id];
    }

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Incidencia no encontrada" 
      });
    }

    res.json({ 
      success: true, 
      message: "Estatus actualizado exitosamente",
      incidencia: result.rows[0] 
    });

  } catch (err) {
    console.error("Error al actualizar estatus:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error interno del servidor",
      error: err.message 
    });
  }
});

// 📌 6. Calificar incidencia
router.patch("/:id/calificar", async (req, res) => {
  const { id } = req.params;
  const { calificacion, comentario_servicio } = req.body;

  try {
    // Validar calificación
    if (!calificacion || calificacion < 1 || calificacion > 5) {
      return res.status(400).json({ 
        success: false, 
        message: "La calificación debe estar entre 1 y 5" 
      });
    }

    const query = `
      UPDATE incidencias 
      SET calificacion = $1, comentario_servicio = $2
      WHERE id = $3 
      RETURNING *`;
    
    const values = [calificacion, comentario_servicio, id];

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Incidencia no encontrada" 
      });
    }

    res.json({ 
      success: true, 
      message: "Incidencia calificada exitosamente",
      incidencia: result.rows[0] 
    });

  } catch (err) {
    console.error("Error al calificar incidencia:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error interno del servidor",
      error: err.message 
    });
  }
});

// 📌 7. Obtener estadísticas
router.get("/stats/general", async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN estatus = 'abierta' THEN 1 END) as abiertas,
        COUNT(CASE WHEN estatus = 'en proceso' THEN 1 END) as en_proceso,
        COUNT(CASE WHEN estatus = 'resuelta' THEN 1 END) as resueltas,
        COUNT(CASE WHEN prioridad = 'alto' THEN 1 END) as prioridad_alta,
        COUNT(CASE WHEN prioridad = 'medio' THEN 1 END) as prioridad_media,
        COUNT(CASE WHEN prioridad = 'bajo' THEN 1 END) as prioridad_baja,
        AVG(calificacion) as calificacion_promedio
      FROM incidencias
    `);

    res.json({ 
        
      success: true, 
      estadisticas: stats.rows[0] 
    });

  } catch (err) {
    console.error("Error al obtener estadísticas:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error interno del servidor",
      error: err.message 
    });
  }
});

// 📌 8. Generar reporte mensual PDF
router.get("/reportes/mensual/:mes/:año", async (req, res) => {
  const { mes, año } = req.params;

  try {
    // Obtener calificaciones del mes
    const query = `
      SELECT 
        i.*,
        u.nombre as usuario_nombre,
        u.correo as usuario_correo
      FROM incidencias i
      JOIN usuarios u ON i.usuario_nomina = u.nomina
      WHERE 
        EXTRACT(MONTH FROM i.fecha_inicio) = $1 
        AND EXTRACT(YEAR FROM i.fecha_inicio) = $2
        AND i.calificacion IS NOT NULL`;

    const result = await pool.query(query, [mes, año]);

    // Crear PDF
    const doc = new PDFDocument();
    const filename = `reporte-${mes}-${año}.pdf`;
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    
    doc.pipe(res);

    // Contenido del PDF
    doc.fontSize(16).text(`Reporte de Calificaciones - ${mes}/${año}`);
    
    let totalCalificacion = 0;
    result.rows.forEach((incidencia, index) => {
      totalCalificacion += incidencia.calificacion;
      doc.fontSize(12).text(`
        Incidencia #${incidencia.id}
        Usuario: ${incidencia.usuario_nombre}
        Calificación: ${incidencia.calificacion}
        Comentario: ${incidencia.comentario_servicio || 'Sin comentario'}
      `);
    });

    const promedio = totalCalificacion / result.rows.length;
    doc.fontSize(14).text(`Calificación Promedio: ${promedio.toFixed(2)}`);

    doc.end();

  } catch (err) {
    console.error("Error al generar reporte:", err);
    res.status(500).json({
      success: false,
      message: "Error interno del servidor",
      error: err.message
    });
  }
});

module.exports = router;