# Agent Notes

## Commits

- Use Conventional Commits format (e.g. `feat:`, `fix:`, `ci:`, `docs:`).
- Commit messages in Spanish.
- Do NOT add attribution trailers (no "Generated with ...", no "Co-Authored-By").

## Deployment

- Deployed on Render (free tier) as web service `gesotec`.
- Custom domain: https://gesotec.branforgedev.com (CNAME en Namecheap -> gesotec.onrender.com).
- Keep-alive: `.github/workflows/keepalive.yml` pings `/api/health` every 10 min.
  `/api/health` also queries Supabase to keep the free DB project awake.
- IMPORTANT: Render blocks outbound SMTP ports (25/465/587). Emails are sent via
  Brevo REST API (`BREVO_API_KEY` env var) — see `backend/services/emailService.js`.
  SMTP (`EMAIL_*`) only works for local dev.
- Frontend JS uses relative `/api` paths — works on any domain.

## Password reset

- Endpoints: `POST /api/auth/forgot-password` and `POST /api/auth/reset-password`.
- Tokens stored hashed (SHA-256) in `password_reset_tokens`, 1h expiry, single-use.
- Pages: `html/RecuperarPassword.html` (request) and `html/ResetPassword.html` (via `?token=`).

## Responsive

- Estilos compartidos: `css/responsive.css` + `js/responsive.js` (hamburguesa,
  sidebar off-canvas, tablas con scroll, grillas a 1 columna).
- IMPORTANTE: `responsive.css` debe ser el ULTIMO <link> de cada pagina porque
  varios CSS de pagina duplican reglas del layout y ganarian si se cargan despues.
- El sidebar usa la clase `sidebar-open` (no `open`, que colisiona con badges
  de estado en los historiales).
- Revisado en emulador ~393px: login, perfiles, historiales, tablero OK.

## Cambio de contraseña

- `POST /api/auth/change-password` (JWT requerido, verifica la contraseña actual).
- `js/cambiarPassword.js` + `css/cambiarPassword.css` (clases `cp-`): inyecta el
  modal, un item en `.user-menu-dropdown` y un boton junto a `#openEditModal`.
- Incluido en los 3 dashboards y en User/TecVerPerfil.

## PWA

- `manifest.webmanifest` en raiz + `sw.js` (service worker) + `js/pwa.js` (registro).
- Estrategia: /api nunca se cachea; HTML/CSS/JS network-first con fallback;
  /images cache-first.
- IMPORTANTE: bump `CACHE_VERSION` en sw.js en cada deploy que cambie archivos
  estaticos, si no los clientes pueden servir versiones viejas.
- Iconos generados en images/ (icon-192, icon-512, apple-touch-icon) desde
  icon_gesotec.png con fondo #1976d2.

## Comentarios en tickets

- Tabla `ticket_comentarios` — SQL en `backend/supabase/create_ticket_comentarios.sql`
  (correr en Supabase SQL Editor una sola vez).
- `GET/POST /api/tickets/:id/comentarios` reusan los permisos de `GET /:id`
  (helper `ticketConPermiso`). Al comentar se notifica in-app a la otra parte.
- Frontend: `js/comentarios.js` (`TicketComments.appendTo(container, ticketId)`)
  + `css/comentarios.css` (clases `tc-`), insertado en los 7 modales de detalle.

## Adjuntos en tickets

- Bucket privado `ticket-adjuntos` en Supabase Storage (5MB max, sin acceso
  publico — descarga solo por URLs firmadas de 1h).
- Tabla `ticket_adjuntos` — SQL en `backend/supabase/create_ticket_adjuntos.sql`
  (correr en Supabase SQL Editor una sola vez).
- `POST /api/tickets/:id/adjuntos` usa multer en memoria (archivo nunca toca
  disco) + `ticketConPermiso`. Crea comentario + adjunto + notificacion.
- `GET /api/tickets/:id/comentarios` devuelve `adjunto` con `url` firmada.
- Frontend: clip en el form de comentarios (`comentarios.js`), chips/preview
  de imagen (`comentarios.css`).

## Toasts y confirmaciones

- `js/toast.js` + `css/toast.css` (clases `tp-`) en las 23 paginas.
- `Toast.show(msg, tipo, ms)` para notificaciones; `Toast.confirm(msg)` es
  Promise<boolean> con modal propio (usar con await).
- IMPORTANTE: `toast.js` sobreescribe `window.alert` -> todo alert() viejo
  ya sale como toast con tipo detectado por keywords. Cargar toast.js ANTES
  que los demas scripts de la pagina.
