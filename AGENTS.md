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
