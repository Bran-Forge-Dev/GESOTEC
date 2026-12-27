// Cambio de contraseña: inyecta el modal y los puntos de entrada
// (item en el menú de usuario y botón junto a "Editar Información").
// Cargado en las páginas con dashboard/perfil.
document.addEventListener('DOMContentLoaded', () => {

    // ---------- Modal ----------
    const overlay = document.createElement('div');
    overlay.className = 'cp-overlay';
    overlay.id = 'cpOverlay';
    overlay.innerHTML = `
        <div class="cp-modal">
            <div class="cp-modal-head">
                <h3>Cambiar Contraseña</h3>
                <span class="cp-close" id="cpClose">&times;</span>
            </div>
            <form class="cp-modal-body" id="cpForm">
                <p class="cp-error" id="cpError"></p>
                <p class="cp-success" id="cpSuccess"></p>
                <div class="cp-group">
                    <label for="cpActual">Contraseña actual</label>
                    <input type="password" id="cpActual" required autocomplete="current-password">
                </div>
                <div class="cp-group">
                    <label for="cpNueva">Nueva contraseña</label>
                    <input type="password" id="cpNueva" required minlength="6" autocomplete="new-password">
                </div>
                <div class="cp-group">
                    <label for="cpConfirmar">Confirmar nueva contraseña</label>
                    <input type="password" id="cpConfirmar" required autocomplete="new-password">
                </div>
                <div class="cp-foot">
                    <button type="button" class="cp-btn-secondary" id="cpCancel">Cancelar</button>
                    <button type="submit" class="cp-btn-primary" id="cpSubmit">Guardar</button>
                </div>
            </form>
        </div>`;
    document.body.appendChild(overlay);

    const form = document.getElementById('cpForm');
    const errorEl = document.getElementById('cpError');
    const successEl = document.getElementById('cpSuccess');

    function abrirModal() {
        form.reset();
        errorEl.style.display = 'none';
        successEl.style.display = 'none';
        overlay.classList.add('cp-visible');
    }

    function cerrarModal() {
        overlay.classList.remove('cp-visible');
    }

    document.getElementById('cpClose').addEventListener('click', cerrarModal);
    document.getElementById('cpCancel').addEventListener('click', cerrarModal);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) cerrarModal();
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorEl.style.display = 'none';
        successEl.style.display = 'none';

        const actual = document.getElementById('cpActual').value;
        const nueva = document.getElementById('cpNueva').value;
        const confirmar = document.getElementById('cpConfirmar').value;

        if (nueva !== confirmar) {
            errorEl.textContent = 'Las contraseñas nuevas no coinciden';
            errorEl.style.display = 'block';
            return;
        }

        const btn = document.getElementById('cpSubmit');
        btn.disabled = true;
        btn.textContent = 'Guardando...';

        try {
            const res = await fetch('/api/auth/change-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ passwordActual: actual, passwordNueva: nueva })
            });
            const data = await res.json();

            if (!res.ok) {
                errorEl.textContent = data.error || 'No se pudo cambiar la contraseña';
                errorEl.style.display = 'block';
                return;
            }

            successEl.textContent = data.message;
            successEl.style.display = 'block';
            form.reset();
            setTimeout(cerrarModal, 1500);
        } catch {
            errorEl.textContent = 'Error de conexión. Intenta de nuevo';
            errorEl.style.display = 'block';
        } finally {
            btn.disabled = false;
            btn.textContent = 'Guardar';
        }
    });

    // ---------- Punto de entrada: menú de usuario (dashboards) ----------
    const dropdown = document.querySelector('.user-menu-dropdown');
    if (dropdown) {
        const item = document.createElement('a');
        item.href = '#';
        item.className = 'user-menu-item';
        item.innerHTML = `
            <svg class="user-menu-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1ZM12 11.99H19C18.47 16.11 15.72 19.78 12 20.93V12H5V6.3L12 3.19V11.99Z" fill="#333"/>
            </svg>
            <span class="user-menu-text">Cambiar Contraseña</span>`;
        item.addEventListener('click', (e) => {
            e.preventDefault();
            abrirModal();
        });
        const logoutItem = dropdown.querySelector('.user-menu-item.danger');
        dropdown.insertBefore(item, logoutItem || null);
    }

    // ---------- Punto de entrada: botón junto a "Editar Información" (VerPerfil) ----------
    const editBtn = document.getElementById('openEditModal');
    if (editBtn) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cp-open-btn';
        btn.textContent = 'Cambiar Contraseña';
        btn.addEventListener('click', abrirModal);
        editBtn.insertAdjacentElement('afterend', btn);
    }
});
