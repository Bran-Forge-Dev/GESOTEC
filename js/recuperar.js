document.addEventListener('DOMContentLoaded', () => {

    // Configuración de la API
    const API_URL = 'https://gesotec.onrender.com/api';

    // Referencias al DOM
    const forgotForm = document.getElementById('forgotForm');
    const userEmail = document.getElementById('userEmail');

    if (!forgotForm || !userEmail) {
        console.error("Error: No se encontraron los elementos del formulario.");
        return;
    }

    // Manejo del envío
    forgotForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const emailIngresado = userEmail.value.trim();

        if (emailIngresado === "") {
            alert("Por favor, ingresa tu correo.");
            return;
        }

        const submitBtn = forgotForm.querySelector('.submit-btn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando...';

        try {
            const response = await fetch(`${API_URL}/auth/forgot-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email: emailIngresado })
            });

            const data = await response.json();

            if (response.ok) {
                alert(data.message);
                window.location.href = '../index.html';
            } else {
                alert(data.error || 'Error al procesar la solicitud');
            }
        } catch (error) {
            console.error('Error en recuperación:', error);
            alert('Error de conexión con el servidor.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Enviar enlace';
        }
    });
});
