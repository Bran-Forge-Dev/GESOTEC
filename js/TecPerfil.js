document.addEventListener('DOMContentLoaded', () => {
    // 1. Verificar si el usuario tiene sesión activa
    const usuario = JSON.parse(localStorage.getItem('gesotec_user'));

    if (!usuario) {
        window.location.href = "../index.html";
        return;
    }

    // 2. Verificar que el usuario sea técnico
    if (usuario.rol !== 'tecnico') {
        window.location.href = "../index.html";
        return;
    }

    // 3. Cargar datos del usuario en la interfaz
    const nombreElement = document.getElementById('displayNombre');
    const correoElement = document.getElementById('displayCorreo');
    const rolElement = document.querySelector('.role-label');

    if (nombreElement) {
        nombreElement.textContent = usuario.nombre + ' ' + (usuario.apellido || '');
    }

    if (correoElement) {
        correoElement.textContent = usuario.email;
    }

    if (rolElement) {
        rolElement.textContent = 'Técnico';
    }

    // 4. Referencias a elementos de la interfaz
    const userAvatarBtn = document.getElementById('userAvatarBtn');
    const userDropdown = document.getElementById('userDropdown');
    const logoutBtn = document.getElementById('logoutBtn');
    const userInitials = document.getElementById('userInitials');
    const userName = document.getElementById('userName');
    const notificationBell = document.getElementById('notificationBell');
    const notificationBadge = document.getElementById('notificationBadge');
    const notificationsDropdown = document.getElementById('notificationsDropdown');
    const notificationModal = document.getElementById('notificationModal');
    const modalBody = document.getElementById('modalBody');
    const modalCloseBtn = document.getElementById('modalCloseBtn');
    let notificacionesActuales = [];
    const notificationsList = document.getElementById('notificationsList');
    const markAllReadBtn = document.getElementById('markAllReadBtn');

    // 5. Actualizar datos del usuario en el menú
    if (userInitials && usuario.nombre) {
        const initials = usuario.nombre.charAt(0).toUpperCase();
        userInitials.textContent = initials;
    }

    if (userName && usuario.nombre) {
        userName.textContent = usuario.nombre + ' ' + (usuario.apellido || '');
    }

    // 6. Toggle del dropdown del menú de usuario
    if (userAvatarBtn && userDropdown) {
        userAvatarBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            userDropdown.classList.toggle('show');
            userAvatarBtn.classList.toggle('active');
            notificationsDropdown.classList.remove('show');
        });
    }

    // 7. Toggle del dropdown de notificaciones al hacer clic en la campana
    if (notificationBell && notificationsDropdown) {
        notificationBell.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            notificationsDropdown.classList.toggle('show');
            userDropdown.classList.remove('show');
            userAvatarBtn.classList.remove('active');
            
            // Cargar notificaciones cuando se abre el dropdown
            if (notificationsDropdown.classList.contains('show')) {
                cargarNotificaciones();
            }
        });
    }

    // 8. Cerrar dropdown al hacer clic fuera
    document.addEventListener('click', (e) => {
        if (userDropdown && !userDropdown.contains(e.target) && !userAvatarBtn.contains(e.target)) {
            userDropdown.classList.remove('show');
            userAvatarBtn.classList.remove('active');
        }
        if (notificationsDropdown && !notificationsDropdown.contains(e.target) && (!notificationBell || !notificationBell.contains(e.target))) {
            notificationsDropdown.classList.remove('show');
        }
    });

    // 9. Manejo del cierre de sesión
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const confirmar = confirm("¿Estás seguro de que deseas cerrar sesión?");
            if (confirmar) {
                localStorage.removeItem('gesotec_user');
                localStorage.removeItem('gesotec_token');
                window.location.href = "../index.html";
            }
        });
    }

    // 10. Efecto visual en las tarjetas
    const cards = document.querySelectorAll('.card-item');
    cards.forEach(card => {
        card.addEventListener('mouseenter', () => {
            card.style.boxShadow = "0 8px 15px rgba(0,0,0,0.2)";
        });
        card.addEventListener('mouseleave', () => {
            card.style.boxShadow = "none";
        });
    });

    // 11. Cargar contador de notificaciones
    async function cargarContadorNotificaciones() {
        try {
            const response = await fetch(`/api/notificaciones/usuario/${usuario.id}/contador`);
            const data = await response.json();

            if (response.ok && data.contador > 0) {
                const badge = document.getElementById('notificationBadge');
                if (badge) {
                    badge.textContent = data.contador;
                    badge.classList.remove('hidden');
                }
            }
        } catch (error) {
            console.error('Error al cargar contador de notificaciones:', error);
        }
    }

    // 12. Cargar notificaciones al iniciar
    cargarContadorNotificaciones();

    // 13. Cargar notificaciones desde la API
    async function cargarNotificaciones() {
        try {
            const response = await fetch(`/api/notificaciones/usuario/${usuario.id}/no-leidas`);
            const data = await response.json();

            if (response.ok) {
                mostrarNotificaciones(data);
            }
        } catch (error) {
            console.error('Error al cargar notificaciones:', error);
        }
    }

    // 14. Mostrar notificaciones en el dropdown
    function mostrarNotificaciones(notificaciones) {
        if (!notificationsList) return;
        notificacionesActuales = notificaciones;

        if (notificaciones.length === 0) {
            notificationsList.innerHTML = `
                <div class="notifications-empty">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 22C6.477 22 2 17.523 2 12C2 6.477 6.477 2 12 2C17.523 2 22 6.477 22 12C22 17.523 17.523 22 12 22ZM12 20C16.418 20 20 16.418 20 12C20 7.582 16.418 4 12 4C7.582 4 4 7.582 4 12C4 16.418 7.582 20 12 20ZM12 11C12.552 11 13 11.448 13 12C13 12.552 12.552 13 12 13C11.448 13 11 12.552 11 12C11 11.448 11.448 11 12 11ZM12 7C12.552 7 13 7.448 13 8V9C13 9.552 12.552 10 12 10C11.448 10 11 9.552 11 9V8C11 7.448 11.448 7 12 7Z" fill="#999"/>
                    </svg>
                    <p>No tienes notificaciones nuevas</p>
                </div>
            `;
            return;
        }

        notificationsList.innerHTML = notificaciones.map(notif => `
            <div class="notification-item unread" data-id="${notif.id}">
                <div class="notification-content">
                    <div class="notification-title">${escapeHtml(notif.titulo)}</div>
                    <div class="notification-message">${escapeHtml(notif.mensaje)}</div>
                    <div class="notification-meta">
                        <span class="notification-time">${formatearTiempo(notif.fecha_creacion)}</span>
                        <span class="notification-type ${notif.tipo}">${formatearTipo(notif.tipo)}</span>
                    </div>
                </div>
            </div>
        `).join('');

        // Agregar event listeners para abrir el detalle en modal
        document.querySelectorAll('.notification-item').forEach(item => {
            item.addEventListener('click', () => {
                const notifId = item.dataset.id;
                const notif = notificacionesActuales.find(n => n.id == notifId);
                abrirModalNotificacion(notif);
            });
        });
    }

    // 15. Abrir modal con detalle del ticket de la notificación
    async function abrirModalNotificacion(notif) {
        if (!notif || !notificationModal || !modalBody) return;

        marcarComoLeida(notif.id);
        notificationsDropdown.classList.remove('show');
        modalBody.innerHTML = '<p style="text-align:center; padding:20px;">Cargando detalles...</p>';
        notificationModal.classList.add('show');

        if (!notif.ticket_id) {
            modalBody.innerHTML = `
                <div class="modal-detail-row"><span class="modal-label">Título</span><span>${escapeHtml(notif.titulo)}</span></div>
                <div class="modal-detail-row"><span class="modal-label">Mensaje</span><span>${escapeHtml(notif.mensaje)}</span></div>
                <div class="modal-detail-row"><span class="modal-label">Fecha</span><span>${formatearFecha(notif.fecha_creacion)}</span></div>
            `;
            return;
        }

        try {
            const response = await fetch(`/api/tickets/${notif.ticket_id}`);
            const ticket = await response.json();
            if (!response.ok) throw new Error(ticket.error);

            modalBody.innerHTML = `
                <div class="modal-detail-row"><span class="modal-label">Ticket</span><span>#${ticket.id}</span></div>
                <div class="modal-detail-row"><span class="modal-label">Motivo</span><span>${escapeHtml(ticket.asunto)}</span></div>
                <div class="modal-detail-row"><span class="modal-label">Descripción</span><span>${escapeHtml(ticket.descripcion) || '-'}</span></div>
                <div class="modal-detail-row"><span class="modal-label">Abierto por</span><span>${escapeHtml(ticket.usuario_nombre)}</span></div>
                <div class="modal-detail-row"><span class="modal-label">Técnico</span><span>${escapeHtml(ticket.tecnico_nombre) || 'Sin asignar'}</span></div>
                <div class="modal-detail-row"><span class="modal-label">Estado</span><span>${ticket.estado}</span></div>
                <div class="modal-detail-row"><span class="modal-label">Prioridad</span><span>${ticket.prioridad}</span></div>
                <div class="modal-detail-row"><span class="modal-label">Abierto</span><span>${formatearFecha(ticket.fecha_creacion)}</span></div>
                <div class="modal-detail-row"><span class="modal-label">Actualizado</span><span>${formatearFecha(ticket.fecha_actualizacion)}</span></div>
            `;
            TicketComments.appendTo(modalBody, notif.ticket_id);
        } catch (error) {
            modalBody.innerHTML = '<p style="text-align:center; padding:20px;">No se pudo cargar el detalle del ticket.</p>';
        }
    }

    // Escapa texto para evitar XSS al insertarlo en innerHTML
    function escapeHtml(texto) {
        if (texto == null) return '';
        const div = document.createElement('div');
        div.textContent = String(texto);
        return div.innerHTML;
    }

    // 16. Formatear fecha completa
    function formatearFecha(fecha) {
        return new Date(fecha).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
    }

    // 17. Cerrar modal
    if (modalCloseBtn && notificationModal) {
        modalCloseBtn.addEventListener('click', () => notificationModal.classList.remove('show'));
        notificationModal.addEventListener('click', (e) => {
            if (e.target === notificationModal) notificationModal.classList.remove('show');
        });
    }

    // 15. Formatear tiempo relativo
    function formatearTiempo(fecha) {
        const ahora = new Date();
        const fechaNotif = new Date(fecha);
        const diffMinutos = Math.floor((ahora - fechaNotif) / 60000);

        if (diffMinutos < 1) return 'Ahora mismo';
        if (diffMinutos < 60) return `Hace ${diffMinutos} min`;
        const diffHoras = Math.floor(diffMinutos / 60);
        if (diffHoras < 24) return `Hace ${diffHoras} h`;
        const diffDias = Math.floor(diffHoras / 24);
        return `Hace ${diffDias} días`;
    }

    // 16. Formatear tipo de notificación
    function formatearTipo(tipo) {
        const tipos = {
            'ticket_asignado': 'Ticket Asignado',
            'ticket_actualizado': 'Actualización',
            'ticket_cerrado': 'Cerrado'
        };
        return tipos[tipo] || tipo;
    }

    // 17. Marcar notificación como leída
    async function marcarComoLeida(notifId) {
        try {
            await fetch(`/api/notificaciones/${notifId}/marcar-leida`, {
                method: 'PUT'
            });
            
            // Recargar notificaciones y contador
            cargarNotificaciones();
            cargarContadorNotificaciones();
        } catch (error) {
            console.error('Error al marcar notificación como leída:', error);
        }
    }

    // 18. Marcar todas las notificaciones como leídas
    if (markAllReadBtn) {
        markAllReadBtn.addEventListener('click', async () => {
            try {
                await fetch(`/api/notificaciones/usuario/${usuario.id}/marcar-todas-leidas`, {
                    method: 'PUT'
                });
                
                // Recargar notificaciones y contador
                cargarNotificaciones();
                cargarContadorNotificaciones();
            } catch (error) {
                console.error('Error al marcar todas como leídas:', error);
            }
        });
    }

    console.log("Panel de Control del Técnico cargado correctamente para:", usuario.nombre);
});