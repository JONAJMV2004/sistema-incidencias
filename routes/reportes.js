const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
const pool = require('../config/database');

// Test route to verify it's working
router.get('/test', (req, res) => {
    res.json({ message: 'Reportes route working' });
});

// Monthly report route
router.get('/mensual/:mes/:año', async (req, res) => {
    try {
        const { mes, año } = req.params;
        const doc = new PDFDocument();

        // Headers para el PDF
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=reporte-${mes}-${año}.pdf`);

        // Pipe PDF directamente a la respuesta HTTP
        doc.pipe(res);

        // Contenido del PDF
        doc.fontSize(20).text('Reporte de Incidencias Mensual', {align: 'center'});
        doc.moveDown();
        doc.fontSize(14).text(`Periodo: Mes ${mes} - Año ${año}`);

        // Obtener datos de incidencias
        const result = await pool.query(`
            SELECT i.*, u.nombre as nombre_usuario 
            FROM incidencias i 
            JOIN usuarios u ON i.usuario_nomina = u.nomina 
            WHERE EXTRACT(MONTH FROM fecha_inicio) = $1 
            AND EXTRACT(YEAR FROM fecha_inicio) = $2
        `, [mes, año]);

        // Agregar datos al PDF
        doc.moveDown().fontSize(12);
        result.rows.forEach((inc, index) => {
            doc.text(`Incidencia #${index + 1}`)
               .text(`Usuario: ${inc.nombre_usuario}`)
               .text(`Estado: ${inc.estatus}`)
               .moveDown();
        });

        // Finalizar el PDF
        doc.end();

    } catch (error) {
        console.error('Error al generar PDF:', error);
        res.status(500).json({ error: 'Error al generar el reporte' });
    }
});

module.exports = router;