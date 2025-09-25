const PDFDocument = require('pdfkit');
const moment = require('moment');
const pool = require('../config/database');

const generarReporteMensual = async (req, res) => {
    const { mes, año } = req.params;
    
    try {
        // Crear documento PDF
        const doc = new PDFDocument();
        
        // Configurar respuesta
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=reporte-${mes}-${año}.pdf`);
        
        // Pipe PDF a la respuesta
        doc.pipe(res);
        
        // Agregar contenido al PDF
        doc.fontSize(20).text('Reporte de Incidencias', {align: 'center'});
        doc.moveDown();
        doc.fontSize(16).text(`Periodo: ${moment().month(mes-1).format('MMMM')} ${año}`);
        
        // Consultar incidencias
        const query = `
            SELECT 
                i.*,
                u.nombre as nombre_usuario
            FROM incidencias i
            JOIN usuarios u ON i.usuario_nomina = u.nomina
            WHERE EXTRACT(MONTH FROM fecha_inicio) = $1
            AND EXTRACT(YEAR FROM fecha_inicio) = $2
        `;
        
        const result = await pool.query(query, [mes, año]);
        
        // Agregar datos al PDF
        doc.moveDown().fontSize(14).text(`Total de Incidencias: ${result.rows.length}`);
        
        result.rows.forEach((incidencia, index) => {
            doc.moveDown()
               .fontSize(12)
               .text(`Incidencia #${index + 1}`)
               .text(`Usuario: ${incidencia.nombre_usuario}`)
               .text(`Descripción: ${incidencia.descripcion}`)
               .text(`Estado: ${incidencia.estatus}`)
               .text(`Fecha: ${moment(incidencia.fecha_inicio).format('DD/MM/YYYY')}`);
        });
        
        // Finalizar PDF
        doc.end();
        
    } catch (error) {
        console.error('Error generando reporte:', error);
        res.status(500).json({
            success: false,
            message: 'Error al generar el reporte'
        });
    }
};

module.exports = {
    generarReporteMensual
};
