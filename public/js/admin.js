// Verificar autenticación de admin
function checkAdminAuth() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));
    
    if (!token || user.rol !== 'admin') {
        window.location.href = '/index.html';
    }
    return token;
}

// Mostrar sección específica
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.add('hidden');
    });
    document.getElementById(sectionId).classList.remove('hidden');
    
    if (sectionId === 'usuarios') loadUsers();
    if (sectionId === 'incidencias') loadIncidencias();
}

// Cargar usuarios
async function loadUsers() {
    const token = checkAdminAuth();
    try {
        const response = await fetch('/api/usuarios', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const users = await response.json();
        
        document.getElementById('usersList').innerHTML = users.map(user => `
            <div class="user-card">
                <h4>${user.nombre}</h4>
                <p>Nómina: ${user.nomina}</p>
                <p>Correo: ${user.correo}</p>
                <p>Rol: ${user.rol}</p>
                <button onclick="editUser('${user.nomina}')" class="btn-primary">Editar</button>
                <button onclick="deleteUser('${user.nomina}')" class="btn-secondary">Eliminar</button>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error:', error);
    }
}

// Mostrar modal de usuario
function showUserForm(nomina = null) {
    const modal = document.getElementById('userModal');
    const form = document.getElementById('userForm');
    modal.classList.remove('hidden');
    
    if (nomina) {
        document.getElementById('modalTitle').textContent = 'Editar Usuario';
        // Cargar datos del usuario
        loadUserData(nomina);
    } else {
        document.getElementById('modalTitle').textContent = 'Nuevo Usuario';
        form.reset();
    }
}

// Cerrar modal
function closeModal() {
    document.getElementById('userModal').classList.add('hidden');
}

// Manejar formulario de usuario
document.getElementById('userForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = checkAdminAuth();
    const nomina = document.getElementById('nomina').value;
    
    const userData = {
        nomina: nomina,
        nombre: document.getElementById('nombre').value,
        correo: document.getElementById('correo').value,
        rol: document.getElementById('rol').value,
        contraseña: document.getElementById('password').value
    };

    try {
        const method = document.getElementById('userId').value ? 'PUT' : 'POST';
        const url = method === 'PUT' ? 
            `/api/usuarios/${nomina}` : 
            '/api/usuarios/register';

        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(userData)
        });

        if (response.ok) {
            closeModal();
            loadUsers();
        }
    } catch (error) {
        console.error('Error:', error);
    }
});

// Generar reporte
async function generateReport() {
    const token = checkAdminAuth();
    const mes = document.getElementById('reportMonth').value;
    const año = document.getElementById('reportYear').value;

    try {
        const response = await fetch(`/api/incidencias/reportes/mensual/${mes}/${año}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `reporte-${mes}-${año}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// Inicializar
document.addEventListener('DOMContentLoaded', () => {
    checkAdminAuth();
    showSection('usuarios');
});