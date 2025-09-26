const PDFDocument = require('pdfkit');
const moment = require('moment');
const pool = require('../config/database');

async function generateMonthlyReport(mes, año) {
    const doc = new PDFDocument();
    
    try {
        // Obtener datos de incidencias del mes
        const query = `
            SELECT 
                i.id,
                i.descripcion,
                i.estatus,
                i.fecha_inicio,
                i.fecha_fin,
                i.calificacion,
                i.comentario_servicio,
                u.nombre as usuario_nombre
            FROM incidencias i
            JOIN usuarios u ON i.usuario_nomina = u.nomina
            WHERE EXTRACT(MONTH FROM i.fecha_inicio) = $1 
            AND EXTRACT(YEAR FROM i.fecha_inicio) = $2
        `;
        
        const result = await pool.query(query, [mes, año]);

        // Configurar PDF
        doc.font('Helvetica-Bold').fontSize(18)
           .text(`Reporte de Incidencias - ${moment().month(mes-1).format('MMMM')} ${año}`, {
               align: 'center'
           });

        doc.moveDown();

        // Estadísticas generales
        const stats = {
            total: result.rows.length,
            resueltas: result.rows.filter(i => i.estatus === 'resuelto').length,
            calificacionPromedio: calculateAverageRating(result.rows)
        };

        doc.fontSize(14)
           .text('Resumen General', {underline: true})
           .fontSize(12)
           .text(`Total de Incidencias: ${stats.total}`)
           .text(`Incidencias Resueltas: ${stats.resueltas}`)
           .text(`Calificación Promedio: ${stats.calificacionPromedio.toFixed(1)}/5.0`);

        doc.moveDown();

        // Detalles de incidencias
        doc.fontSize(14).text('Detalle de Incidencias', {underline: true});
        
        result.rows.forEach(incidencia => {
            doc.moveDown()
               .fontSize(12)
               .text(`ID: ${incidencia.id}`)
               .text(`Usuario: ${incidencia.usuario_nombre}`)
               .text(`Estado: ${incidencia.estatus}`)
               .text(`Fecha: ${moment(incidencia.fecha_inicio).format('DD/MM/YYYY')}`)
               .text(`Calificación: ${incidencia.calificacion || 'Sin calificar'}`);
            
            if(incidencia.comentario_servicio) {
                doc.text(`Comentario: ${incidencia.comentario_servicio}`);
            }
        });

        return doc;
    } catch (error) {
        throw error;
    }
}

function calculateAverageRating(incidencias) {
    const calificaciones = incidencias
        .filter(i => i.calificacion)
        .map(i => i.calificacion);
    
    return calificaciones.length > 0 
        ? calificaciones.reduce((a, b) => a + b) / calificaciones.length 
        : 0;
}

module.exports = { generateMonthlyReport };
