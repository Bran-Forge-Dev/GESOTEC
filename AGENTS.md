# Agent Notes

## Commits

- Use Conventional Commits format (e.g. `feat:`, `fix:`, `ci:`, `docs:`).
- Commit messages in Spanish.
- Do NOT add attribution trailers (no "Generated with ...", no "Co-Authored-By").

## Deployment

- Deployed on Render (free tier) as web service `gesotec` -> https://gesotec.onrender.com
- Keep-alive: `.github/workflows/keepalive.yml` pings `/api/health` every 10 min.
  URL can be overridden with `RENDER_URL` repo variable.
