// Menú responsive: agrega botón hamburguesa y controla el sidebar off-canvas.
// Cargado en todas las páginas protegidas.
document.addEventListener('DOMContentLoaded', () => {
    const sidebar = document.querySelector('.sidebar');
    const titleBlock = document.querySelector('.header-title-block');
    if (!sidebar || !titleBlock) return;

    // Botón hamburguesa dentro del header
    const menuBtn = document.createElement('button');
    menuBtn.className = 'menu-toggle';
    menuBtn.setAttribute('aria-label', 'Abrir menú');
    menuBtn.innerHTML = '☰';
    titleBlock.insertBefore(menuBtn, titleBlock.firstChild);

    // Overlay oscuro detrás del sidebar
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);

    function cerrarMenu() {
        sidebar.classList.remove('sidebar-open');
        overlay.classList.remove('show');
    }

    menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        sidebar.classList.toggle('sidebar-open');
        overlay.classList.toggle('show', sidebar.classList.contains('sidebar-open'));
    });

    overlay.addEventListener('click', cerrarMenu);

    // Cerrar al navegar
    sidebar.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', cerrarMenu);
    });
});
