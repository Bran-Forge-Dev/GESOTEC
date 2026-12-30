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

    function renderAdjunto(adj) {
        if (!adj || !adj.url) return '';
        const kb = adj.tamano ? ` (${Math.max(1, Math.round(adj.tamano / 1024))} KB)` : '';
        if (adj.mime && adj.mime.startsWith('image/')) {
            return `<a class="tc-adjunto" href="${esc(adj.url)}" target="_blank" rel="noopener">
                <img class="tc-adjunto-img" src="${esc(adj.url)}" alt="${esc(adj.nombre)}" loading="lazy">
                <span class="tc-adjunto-nombre">${esc(adj.nombre)}${kb}</span>
            </a>`;
        }
        return `<a class="tc-adjunto tc-adjunto-file" href="${esc(adj.url)}" target="_blank" rel="noopener">📎 ${esc(adj.nombre)}${kb}</a>`;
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
                ${renderAdjunto(c.adjunto)}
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
            <div class="tc-archivo-sel" hidden>
                <span class="tc-archivo-nombre"></span>
                <button type="button" class="tc-archivo-quitar" title="Quitar archivo">✕</button>
            </div>
            <form class="tc-form">
                <textarea class="tc-input" rows="2" maxlength="1000"
                          placeholder="Escribe un comentario o seguimiento..."></textarea>
                <label class="tc-clip" title="Adjuntar archivo (imagen, PDF, txt, doc; máx 5MB)">📎
                    <input type="file" class="tc-file" hidden
                           accept="image/png,image/jpeg,image/gif,image/webp,.pdf,.txt,.doc,.docx">
                </label>
                <button type="submit" class="tc-send">Enviar</button>
            </form>`;
        container.appendChild(section);

        const lista = section.querySelector('.tc-list');
        const form = section.querySelector('.tc-form');
        const input = section.querySelector('.tc-input');
        const fileInput = section.querySelector('.tc-file');
        const archivoSel = section.querySelector('.tc-archivo-sel');
        const archivoNombre = section.querySelector('.tc-archivo-nombre');
        const btnQuitar = section.querySelector('.tc-archivo-quitar');
        const btn = section.querySelector('.tc-send');

        cargar(lista, ticketId);

        fileInput.addEventListener('change', () => {
            const f = fileInput.files[0];
            if (!f) {
                archivoSel.hidden = true;
                return;
            }
            if (f.size > 5 * 1024 * 1024) {
                alert('El archivo supera el máximo de 5MB');
                fileInput.value = '';
                return;
            }
            archivoNombre.textContent = `📎 ${f.name}`;
            archivoSel.hidden = false;
        });

        btnQuitar.addEventListener('click', () => {
            fileInput.value = '';
            archivoSel.hidden = true;
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const mensaje = input.value.trim();
            const archivo = fileInput.files[0];
            if (!mensaje && !archivo) return;

            btn.disabled = true;
            btn.textContent = archivo ? 'Subiendo...' : 'Enviando...';
            try {
                let res;
                if (archivo) {
                    const fd = new FormData();
                    fd.append('archivo', archivo);
                    if (mensaje) fd.append('mensaje', mensaje);
                    res = await fetch(`/api/tickets/${ticketId}/adjuntos`, {
                        method: 'POST',
                        body: fd
                    });
                } else {
                    res = await fetch(`/api/tickets/${ticketId}/comentarios`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ mensaje })
                    });
                }
                if (!res.ok) {
                    const data = await res.json().catch(() => ({}));
                    throw new Error(data.error || 'Error al enviar');
                }
                input.value = '';
                fileInput.value = '';
                archivoSel.hidden = true;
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
