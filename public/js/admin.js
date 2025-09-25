// Verificar autenticación
function checkAuth() {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user || user.rol !== 'admin') {
        window.location.href = '/index.html';
    }
}

// Mostrar sección específica
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.add('hidden');
    });
    document.getElementById(sectionId).classList.remove('hidden');
    
    // Actualizar botones activos
    document.querySelectorAll('.nav-buttons button').forEach(button => {
        button.classList.remove('active');
    });
    document.querySelector(`button[onclick="showSection('${sectionId}')"]`).classList.add('active');
    
    // Cargar datos según la sección
    if (sectionId === 'dashboard') loadDashboardStats();
    if (sectionId === 'usuarios') loadUsers();
    if (sectionId === 'incidencias') loadIncidencias();
}

// Cargar usuarios
async function loadUsers() {
    try {
        const response = await fetch('/api/usuarios', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        const users = await response.json();
        
        document.getElementById('usersList').innerHTML = users.map(user => `
            <div class="user-card">
                <h4>${user.nombre}</h4>
                <p>Nómina: ${user.nomina}</p>
                <p>Rol: ${user.rol}</p>
                <button onclick="editUser('${user.nomina}')">Editar</button>
                <button onclick="deleteUser('${user.nomina}')">Eliminar</button>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error:', error);
    }
}

// Cerrar sesión
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/index.html';
}

// Inicializar
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    showSection('dashboard'); // Asegura que el dashboard sea la vista inicial
    loadDashboardStats();
});

async function loadDashboardStats() {
    try {
        const user = JSON.parse(localStorage.getItem('user'));
        document.getElementById('welcomeMessage').textContent = `Bienvenido, ${user.nombre}`;
        
        // Aquí puedes agregar la lógica para cargar las estadísticas
        // Por ahora usaremos datos de ejemplo
        document.getElementById('pendingIncidents').textContent = '5';
        document.getElementById('inProgressIncidents').textContent = '3';
        document.getElementById('resolvedIncidents').textContent = '10';
        
        // Cargar actividad reciente
        document.getElementById('recentActivity').innerHTML = `
            <div class="activity-item">
                <p>Últimas incidencias reportadas aparecerán aquí</p>
            </div>
        `;
    } catch (error) {
        console.error('Error cargando estadísticas:', error);
    }
}

async function generateReport() {
    try {
        const mes = document.getElementById('reportMonth').value;
        const año = document.getElementById('reportYear').value;
        
        const response = await fetch(`/api/reportes/mensual/${mes}/${año}`);
        
        if (!response.ok) {
            throw new Error('Error al generar el reporte');
        }

        // Convertir la respuesta a blob
        const blob = await response.blob();
        
        // Crear URL y descargar
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `reporte-${mes}-${año}.pdf`;
        
        document.body.appendChild(a);
        a.click();
        
        // Limpieza
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error al generar el reporte');
    }
}

async function testConnection() {
    try {
        const response = await fetch('/api/reportes/test');
        const data = await response.json();
        console.log('Test response:', data);
    } catch (error) {
        console.error('Connection error:', error);
    }
}

// Call this function to test
testConnection();