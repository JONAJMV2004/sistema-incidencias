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

// Funciones de gestión de usuarios
let users = [];

// Agregar variable para almacenar usuarios filtrados
let filteredUsers = [];

async function loadUsers() {
    try {
        const response = await fetch('/api/usuarios', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        users = await response.json();
        filteredUsers = [...users]; // Copiar usuarios para filtrado
        renderUsers();
        console.log('Usuarios cargados:', users); // Para debugging
    } catch (error) {
        console.error('Error:', error);
        showMessage('Error al cargar usuarios', 'error');
    }
}

// Agregar función de búsqueda
function searchUsers(searchTerm) {
    searchTerm = searchTerm.toLowerCase();
    filteredUsers = users.filter(user => 
        user.nombre.toLowerCase().includes(searchTerm) ||
        user.nomina.toLowerCase().includes(searchTerm) ||
        user.correo.toLowerCase().includes(searchTerm)
    );
    renderUsers();
}

// Modificar la función renderUsers para usar usuarios filtrados
function renderUsers() {
    const usersList = document.getElementById('usersList');
    if (!usersList) {
        console.error('Error: No se encontró el elemento usersList');
        return;
    }

    usersList.innerHTML = filteredUsers.map(user => `
        <div class="user-row">
            <div class="user-info">
                <i class="fas fa-user"></i>
                <div>
                    <h4>${user.nombre}</h4>
                    <small>Nómina: ${user.nomina} | Correo: ${user.correo} | Rol: ${user.rol}</small>
                </div>
            </div>
            <div class="user-actions">
                <button onclick="editUser('${user.nomina}')" class="btn-edit">
                    <i class="fas fa-edit"></i> Editar
                </button>
                <button onclick="deleteUser('${user.nomina}')" class="btn-delete">
                    <i class="fas fa-trash"></i> Eliminar
                </button>
            </div>
        </div>
    `).join('') || '<p>No se encontraron usuarios</p>';
}

async function handleUserSubmit(event) {
    event.preventDefault();
    
    try {
        const formData = {
            nomina: document.getElementById('nomina').value,
            nombre: document.getElementById('nombre').value,
            correo: document.getElementById('correo').value,
            password: document.getElementById('password').value,
            rol: document.getElementById('rol').value
        };

        console.log('Enviando datos:', formData); // Debug

        const response = await fetch('/api/usuarios/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(formData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Error al guardar usuario');
        }

        const result = await response.json();
        console.log('Usuario guardado:', result); // Debug

        showMessage('Usuario guardado exitosamente', 'success');
        closeUserModal();
        await loadUsers(); // Recargar lista de usuarios
    } catch (error) {
        console.error('Error:', error);
        showMessage(error.message || 'Error al guardar usuario', 'error');
    }
}

async function deleteUser(nomina) {
    if (!confirm('¿Estás seguro de eliminar este usuario?')) return;

    try {
        const response = await fetch(`/api/usuarios/${nomina}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (!response.ok) throw new Error('Error al eliminar usuario');

        loadUsers();
        showMessage('Usuario eliminado exitosamente', 'success');
    } catch (error) {
        console.error('Error:', error);
        showMessage('Error al eliminar usuario', 'error');
    }
}

function showMessage(message, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    document.body.appendChild(messageDiv);
    setTimeout(() => messageDiv.remove(), 3000);
}

// Inicializar
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    showSection('dashboard'); // Asegura que el dashboard sea la vista inicial
    loadDashboardStats();
    loadUsers();
});

async function loadDashboardStats() {
    try {
        // Cargar conteos de incidencias
        const response = await fetch('/api/incidencias/stats', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        const stats = await response.json();
        
        // Actualizar números en el dashboard
        document.getElementById('pendingCount').textContent = stats.pending;
        document.getElementById('inProcessCount').textContent = stats.inProcess;
        document.getElementById('resolvedCount').textContent = stats.resolved;
        
        // Cargar actividad reciente
        const activityResponse = await fetch('/api/incidencias/recent', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        const activities = await activityResponse.json();
        
        // Mostrar actividades recientes
        const activityList = document.getElementById('recentActivity');
        activityList.innerHTML = activities.map(activity => `
            <div class="activity-item">
                <div class="activity-icon ${activity.status}">
                    <i class="fas ${getStatusIcon(activity.status)}"></i>
                </div>
                <div class="activity-details">
                    <div class="activity-title">${activity.description}</div>
                    <div class="activity-meta">
                        Reportado por: ${activity.user}
                        <span class="activity-time">${formatDate(activity.date)}</span>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

function getStatusIcon(status) {
    switch(status) {
        case 'pending': return 'fa-clock';
        case 'process': return 'fa-tools';
        case 'resolved': return 'fa-check';
        default: return 'fa-info-circle';
    }
}

function formatDate(date) {
    return new Date(date).toLocaleDateString('es-MX', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
    });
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

function showUserList() {
    document.getElementById('usersListSection').classList.remove('hidden');
    loadUsers(); // Carga la lista de usuarios
}

async function showIncidenciasByStatus(status) {
    try {
        const response = await fetch(`/api/incidencias/status/${status}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        const incidencias = await response.json();

        // Cambiar a la sección de incidencias
        showSection('incidencias');
        
        // Actualizar el título y contenido
        const incidenciasSection = document.querySelector('#incidencias');
        incidenciasSection.innerHTML = `
            <div class="section-header">
                <h3>Incidencias ${getStatusText(status)}</h3>
                <button onclick="showSection('dashboard')" class="btn-secondary">
                    <i class="fas fa-arrow-left"></i> Volver
                </button>
            </div>
            <div class="incidencias-filtradas">
                ${incidencias.length > 0 ? incidencias.map(incidencia => `
                    <div class="incidencia-item">
                        <div class="incidencia-info">
                            <h4>${incidencia.descripcion}</h4>
                            <p>Usuario: ${incidencia.usuario_nombre}</p>
                            <p>Fecha: ${formatDate(incidencia.fecha_inicio)}</p>
                        </div>
                        <div class="incidencia-actions">
                            <button onclick="viewIncidenciaDetails(${incidencia.id})" class="btn-primary">
                                Ver Detalles
                            </button>
                        </div>
                    </div>
                `).join('') : '<p>No hay incidencias en este estado</p>'}
            </div>
        `;
    } catch (error) {
        console.error('Error:', error);
        showMessage('Error al cargar incidencias', 'error');
    }
}

function getStatusText(status) {
    const statusMap = {
        'pendiente': 'Pendientes',
        'en_proceso': 'En Proceso',
        'resuelto': 'Resueltas'
    };
    return statusMap[status] || status;
}

async function viewIncidenciaDetails(id) {
    // Implementar vista detallada de incidencia
    console.log('Ver detalles de incidencia:', id);
}

function showAddUserModal() {
    const modal = document.getElementById('userModal');
    const form = document.getElementById('userForm');
    document.getElementById('modalTitle').textContent = 'Nuevo Usuario';
    form.reset();
    modal.classList.remove('hidden');
}

function closeUserModal() {
    document.getElementById('userModal').classList.add('hidden');
}

async function editUser(nomina) {
    try {
        const response = await fetch(`/api/usuarios/${nomina}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        const user = await response.json();

        // Llenar el formulario con los datos del usuario
        document.getElementById('nomina').value = user.nomina;
        document.getElementById('nombre').value = user.nombre;
        document.getElementById('correo').value = user.correo;
        document.getElementById('rol').value = user.rol;
        document.getElementById('password').value = '';

        // Mostrar modal
        document.getElementById('modalTitle').textContent = 'Editar Usuario';
        document.getElementById('userModal').classList.remove('hidden');
    } catch (error) {
        console.error('Error:', error);
        showMessage('Error al cargar usuario', 'error');
    }
}

// Agregar event listener para el buscador
document.addEventListener('DOMContentLoaded', () => {
    // ...existing code...

    // Agregar buscador al DOM si no existe
    const usuariosSection = document.getElementById('usuarios');
    if (usuariosSection && !document.getElementById('searchUser')) {
        const searchBox = document.createElement('div');
        searchBox.className = 'search-box';
        searchBox.innerHTML = `
            <input 
                type="text" 
                id="searchUser" 
                placeholder="Buscar usuarios..." 
                class="search-input"
            >
        `;
        usuariosSection.insertBefore(searchBox, usuariosSection.firstChild);

        // Agregar evento de búsqueda
        document.getElementById('searchUser').addEventListener('input', (e) => {
            searchUsers(e.target.value);
        });
    }
});