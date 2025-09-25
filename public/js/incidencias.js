// Verificar autenticación
function checkAuth() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/index.html';
    }
    return token;
}

// Mostrar nombre del usuario
function showUserInfo() {
    const user = JSON.parse(localStorage.getItem('user'));
    document.getElementById('userName').textContent = `Usuario: ${user.nombre}`;
}

// Cargar incidencias del usuario
async function loadIncidencias() {
    const token = checkAuth();
    const user = JSON.parse(localStorage.getItem('user'));

    try {
        const response = await fetch(`/api/incidencias/usuario/${user.nomina}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const data = await response.json();

        const incidenciasList = document.getElementById('incidenciasList');
        incidenciasList.innerHTML = data.map(incidencia => `
            <div class="incidencia-card">
                <h4>Incidencia #${incidencia.id}</h4>
                <p>${incidencia.descripcion}</p>
                <span class="estado estado-${incidencia.estatus}">${incidencia.estatus}</span>
                <p>Prioridad: ${incidencia.prioridad}</p>
                <p>Fecha: ${new Date(incidencia.fecha_inicio).toLocaleDateString()}</p>
                ${incidencia.estatus === 'resuelto' && !incidencia.calificacion ? `
                    <div class="calificacion">
                        <button onclick="calificarIncidencia(${incidencia.id})">Calificar Servicio</button>
                    </div>
                ` : ''}
            </div>
        `).join('');
    } catch (error) {
        console.error('Error:', error);
    }
}

// Enviar nueva incidencia
document.getElementById('incidenciaForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = checkAuth();
    const user = JSON.parse(localStorage.getItem('user'));

    const formData = {
        usuario_nomina: user.nomina,
        descripcion: document.getElementById('descripcion').value,
        prioridad: document.getElementById('prioridad').value
    };

    try {
        const response = await fetch('/api/incidencias', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();
        if (data.success) {
            alert('Incidencia reportada exitosamente');
            document.getElementById('incidenciaForm').reset();
            loadIncidencias();
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al reportar la incidencia');
    }
});

// Función para calificar incidencia
async function calificarIncidencia(id) {
    const calificacion = prompt('Califica el servicio (1-5):');
    const comentario = prompt('Deja un comentario sobre el servicio:');
    
    if (calificacion && comentario) {
        const token = checkAuth();
        try {
            const response = await fetch(`/api/incidencias/${id}/calificar`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ calificacion, comentario_servicio: comentario })
            });

            const data = await response.json();
            if (data.success) {
                alert('Gracias por tu calificación');
                loadIncidencias();
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error al calificar la incidencia');
        }
    }
}

// Cerrar sesión
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/index.html';
}

// Cargar datos al iniciar
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    showUserInfo();
    loadIncidencias();
});