// Toasts y confirmaciones compartidas.
// Toast.show(msg, tipo, duracion) — notificaciones no bloqueantes.
// Toast.confirm(msg) — Promise<boolean> con modal propio.
// Además redirige window.alert a Toast.show para mejorar todas las
// alertas existentes sin tocar cada call site.
window.Toast = (() => {

    const ICONS = { success: '✓', error: '✕', info: 'ℹ' };

    function container() {
        let c = document.querySelector('.tp-container');
        if (!c) {
            c = document.createElement('div');
            c.className = 'tp-container';
            document.body.appendChild(c);
        }
        return c;
    }

    function show(msg, type = 'info', duration = 3800) {
        const t = document.createElement('div');
        t.className = `tp-toast tp-toast-${type}`;
        t.innerHTML = `<span class="tp-icon">${ICONS[type] || ICONS.info}</span>
                       <span class="tp-msg"></span>
                       <button class="tp-close" aria-label="Cerrar">✕</button>`;
        t.querySelector('.tp-msg').textContent = msg;
        const cerrar = () => {
            t.classList.add('tp-out');
            setTimeout(() => t.remove(), 260);
        };
        t.querySelector('.tp-close').addEventListener('click', cerrar);
        container().appendChild(t);
        if (duration > 0) setTimeout(cerrar, duration);
        return cerrar;
    }

    // Modal de confirmación propio — resuelve true/false
    function confirmDialog(msg) {
        return new Promise((resolve) => {
            const ov = document.createElement('div');
            ov.className = 'tp-modal-overlay';
            ov.innerHTML = `
                <div class="tp-modal" role="dialog" aria-modal="true">
                    <p class="tp-modal-msg"></p>
                    <div class="tp-modal-actions">
                        <button class="tp-btn tp-btn-cancel">Cancelar</button>
                        <button class="tp-btn tp-btn-ok">Confirmar</button>
                    </div>
                </div>`;
            ov.querySelector('.tp-modal-msg').textContent = msg;

            const fin = (val) => { ov.remove(); document.removeEventListener('keydown', onKey); resolve(val); };
            const onKey = (e) => { if (e.key === 'Escape') fin(false); };

            ov.querySelector('.tp-btn-ok').addEventListener('click', () => fin(true));
            ov.querySelector('.tp-btn-cancel').addEventListener('click', () => fin(false));
            ov.addEventListener('click', (e) => { if (e.target === ov) fin(false); });
            document.addEventListener('keydown', onKey);

            document.body.appendChild(ov);
            ov.querySelector('.tp-btn-ok').focus();
        });
    }

    // Clasifica el texto de un alert() viejo como success/error/info
    function tipoDe(msg) {
        const s = String(msg).toLowerCase();
        if (/\berror\b|falló|fallo|no se pudo|incorrecta|inválid|expir|no encontrado|no tienes permisos|supera|vacío|requerid|debe\b|por favor/.test(s)) return 'error';
        if (/éxito|correctamente|exitosamente|guardado|creado|actualizado|enviad[oa]|cerrado|cambiada|asignad[oa]|registrad[oa]/.test(s)) return 'success';
        return 'info';
    }

    // Redirige alert() nativo a toast (mantiene call sites intactos)
    window.alert = (msg) => show(String(msg), tipoDe(msg));

    return { show, confirm: confirmDialog };
})();
