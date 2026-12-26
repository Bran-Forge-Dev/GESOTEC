// Interceptor global de fetch: agrega el JWT a las llamadas /api
// y redirige al login cuando el token falta o expira (401).
// Debe cargarse ANTES que el script de cada página.
(function () {
    const originalFetch = window.fetch;

    window.fetch = function (url, options = {}) {
        const isApiCall = typeof url === 'string' && url.startsWith('/api');

        if (isApiCall) {
            const token = localStorage.getItem('gesotec_token');
            options.headers = {
                ...(options.headers || {}),
                ...(token ? { 'Authorization': `Bearer ${token}` } : {})
            };
        }

        return originalFetch(url, options).then(response => {
            if (isApiCall && response.status === 401) {
                localStorage.removeItem('gesotec_user');
                localStorage.removeItem('gesotec_token');
                window.location.href = '/index.html';
            }
            return response;
        });
    };
})();
