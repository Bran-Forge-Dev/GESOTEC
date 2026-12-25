document.addEventListener('DOMContentLoaded', () => {

    // Configuración de la API
    const API_URL = 'https://gesotec.onrender.com/api';

    // Obtener token de la URL
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');

    // Referencias al DOM
    const resetForm = document.getElementById('resetForm');
    const userPass = document.getElementById('userPass');
    const userPassConfirm = document.getElementById('userPassConfirm');
    const eyeBtn = document.getElementById('eyeBtn');

    if (!resetForm || !userPass || !userPassConfirm) {
        console.error("Error: No se encontraron los elementos del formulario.");
        return;
    }

    if (!token) {
        alert('El enlace es inválido. Solicita uno nuevo desde la página de inicio de sesión.');
        window.location.href = '../index.html';
        return;
    }

    // Mostrar/ocultar contraseña
    if (eyeBtn) {
        eyeBtn.addEventListener('click', () => {
            const isPassword = userPass.type === 'password';
            userPass.type = isPassword ? 'text' : 'password';
            userPassConfirm.type = isPassword ? 'text' : 'password';
            eyeBtn.textContent = isPassword ? '🔒' : '👁';
        });
    }

    // Manejo del envío
    resetForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const passIngresada = userPass.value;
        const passConfirmada = userPassConfirm.value;

        if (passIngresada.length < 6) {
            alert('La contraseña debe tener al menos 6 caracteres.');
            return;
        }

        if (passIngresada !== passConfirmada) {
            alert('Las contraseñas no coinciden.');
            return;
        }

        const submitBtn = resetForm.querySelector('.submit-btn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Restableciendo...';

        try {
            const response = await fetch(`${API_URL}/auth/reset-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ token, password: passIngresada })
            });

            const data = await response.json();

            if (response.ok) {
                alert('Contraseña actualizada exitosamente. Ya puedes iniciar sesión.');
                window.location.href = '../index.html';
            } else {
                alert(data.error || 'Error al restablecer la contraseña');
            }
        } catch (error) {
            console.error('Error en reset:', error);
            alert('Error de conexión con el servidor.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Restablecer contraseña';
        }
    });
});
