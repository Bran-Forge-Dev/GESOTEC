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

## Pendientes

- Responsive: auditar dashboards en móvil (<600px) — media queries para tarjetas,
  tablas con scroll horizontal, menús que colapsen. Prioridad media.
- Seguridad API: los endpoints no tienen autenticación (cualquiera puede llamar
  /api/users, /api/tickets, etc.) — evaluar middleware con JWT o sesión.
- `/api/auth/register` permite self-registro con rol 'admin' — restringir.
