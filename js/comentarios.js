// Hilo de comentarios de un ticket — componente compartido.
// Uso: TicketComments.appendTo(contenedor, ticketId)
// Requiere que authFetch.js esté cargado (agrega el token a fetch).
window.TicketComments = (() => {

    function esc(texto) {
        const div = document.createElement('div');
        div.textContent = texto == null ? '' : String(texto);
        return div.innerHTML;
    }

    function fechaCorta(fecha) {
        return new Date(fecha).toLocaleString('es-MX', {
            day: 'numeric', month: 'short',
            hour: '2-digit', minute: '2-digit'
        });
    }

    function renderComentario(c) {
        return `
            <div class="tc-msg">
                <div class="tc-msg-head">
                    <span class="tc-autor">${esc(c.autor_nombre)}</span>
                    <span class="tc-rol tc-rol-${esc(c.autor_rol)}">${esc(c.autor_rol)}</span>
                    <span class="tc-fecha">${fechaCorta(c.fecha_creacion)}</span>
                </div>
                <div class="tc-texto">${esc(c.mensaje)}</div>
            </div>`;
    }

    async function cargar(lista, ticketId) {
        try {
            const res = await fetch(`/api/tickets/${ticketId}/comentarios`);
            if (!res.ok) throw new Error();
            const comentarios = await res.json();

            if (comentarios.length === 0) {
                lista.innerHTML = '<p class="tc-vacio">Aún no hay comentarios en este ticket.</p>';
                return;
            }
            lista.innerHTML = comentarios.map(renderComentario).join('');
            lista.scrollTop = lista.scrollHeight;
        } catch {
            lista.innerHTML = '<p class="tc-error">No se pudieron cargar los comentarios.</p>';
        }
    }

    // Agrega la sección de comentarios al final de `container`
    // y carga el hilo del ticket `ticketId`.
    function appendTo(container, ticketId) {
        if (!container) return;

        const viejo = container.querySelector('.tc-section');
        if (viejo) viejo.remove();

        const section = document.createElement('div');
        section.className = 'tc-section';
        section.innerHTML = `
            <h4 class="tc-title">💬 Comentarios</h4>
            <div class="tc-list"><p class="tc-vacio">Cargando...</p></div>
            <form class="tc-form">
                <textarea class="tc-input" rows="2" maxlength="1000"
                          placeholder="Escribe un comentario o seguimiento..." required></textarea>
                <button type="submit" class="tc-send">Enviar</button>
            </form>`;
        container.appendChild(section);

        const lista = section.querySelector('.tc-list');
        const form = section.querySelector('.tc-form');
        const input = section.querySelector('.tc-input');
        const btn = section.querySelector('.tc-send');

        cargar(lista, ticketId);

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const mensaje = input.value.trim();
            if (!mensaje) return;

            btn.disabled = true;
            btn.textContent = 'Enviando...';
            try {
                const res = await fetch(`/api/tickets/${ticketId}/comentarios`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ mensaje })
                });
                if (!res.ok) {
                    const data = await res.json().catch(() => ({}));
                    throw new Error(data.error || 'Error al enviar');
                }
                input.value = '';
                await cargar(lista, ticketId);
            } catch (err) {
                alert(err.message || 'No se pudo enviar el comentario');
            } finally {
                btn.disabled = false;
                btn.textContent = 'Enviar';
            }
        });
    }

    return { appendTo };
})();
