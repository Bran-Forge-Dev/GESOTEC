// Registra el Service Worker para soporte PWA.
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .catch((err) => console.warn('SW no registrado:', err));
    });
}
