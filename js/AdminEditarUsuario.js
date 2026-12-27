document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('editUserForm');
    const API_URL = '/api';

    if (!form) return;

    const params = new URLSearchParams(window.location.search);
    const userId = params.get('id');

    if (!userId) {
        alert('No se especificó un usuario a editar.');
        window.location.href = 'AdminGestionUsuarios.html';
        return;
    }

    // Cargar datos actuales del usuario
    async function cargarUsuario() {
        try {
            const res = await fetch(`${API_URL}/users/${userId}`);
            if (!res.ok) {
                alert('No se pudo cargar el usuario.');
                window.location.href = 'AdminGestionUsuarios.html';
                return;
            }
            const user = await res.json();

            // El campo nombre guarda nombre + apellido como en la lista
            const nombreCompleto = [user.nombre, user.apellido].filter(Boolean).join(' ');
            document.getElementById('userName').value = nombreCompleto;
            document.getElementById('userEmail').value = user.email;
            document.getElementById('userRole').value = user.rol;
            document.getElementById('userTelefono').value = user.telefono || '';
            document.getElementById('userDepartamento').value = user.departamento || '';
            document.getElementById('userIdEmpleado').value = user.id_empleado || '';
            document.getElementById('userFechaIngreso').value = user.fecha_ingreso ? user.fecha_ingreso.split('T')[0] : '';
            document.getElementById('userTurno').value = user.turno || '';
            document.getElementById('userActivo').value = String(user.activo !== false);
        } catch (error) {
            console.error('Error al cargar usuario:', error);
            alert('Error de conexión con el servidor.');
        }
    }

    cargarUsuario();

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const nombreCompleto = document.getElementById('userName').value.trim();
        const partes = nombreCompleto.split(/\s+/);
        const nombre = partes.shift() || '';
        const apellido = partes.join(' ');

        const submitBtn = form.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Guardando...';

        try {
            const res = await fetch(`${API_URL}/users/${userId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nombre,
                    apellido,
                    rol: document.getElementById('userRole').value,
                    telefono: document.getElementById('userTelefono').value || null,
                    departamento: document.getElementById('userDepartamento').value || null,
                    id_empleado: document.getElementById('userIdEmpleado').value || null,
                    fecha_ingreso: document.getElementById('userFechaIngreso').value || null,
                    turno: document.getElementById('userTurno').value || null,
                    activo: document.getElementById('userActivo').value === 'true'
                })
            });

            const data = await res.json();

            if (res.ok) {
                alert('Usuario actualizado con éxito.');
                window.location.href = 'AdminGestionUsuarios.html';
            } else {
                alert(data.error || 'Error al actualizar usuario');
            }
        } catch (error) {
            console.error('Error al actualizar usuario:', error);
            alert('Error de conexión con el servidor.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Guardar Cambios';
        }
    });
});
