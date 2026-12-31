# GESOTEC — Documentación Técnica del Proyecto

**Sistema de Gestión de Soporte Técnico (Help Desk)**

- **Producción:** https://gesotec.branforgedev.com
- **Repositorio:** GitHub `Bran-Forge-Dev/GESOTEC` (rama `main`)
- **Tipo:** Aplicación web PWA — Node.js/Express + Supabase (PostgreSQL)

---

## 1. Descripción General

GESOTEC es una mesa de ayuda (help desk) que permite a los empleados de una
organización reportar problemas técnicos como *tickets*, que los técnicos
atienden y resuelven, y que un administrador supervisa, asigna y mide.

El ciclo de vida del ticket es:

```
Abierto → En Proceso → Resuelto → Cerrado
```

- El **usuario** crea el ticket (con descripción, prioridad y archivo adjunto),
  comenta en el hilo de seguimiento y, cuando el técnico lo marca como
  *Resuelto*, valida la solución: **califica al técnico y cierra el ticket**.
- El **técnico** ve solo sus tickets asignados, cambia su estado (no puede
  cerrarlos), y se comunica con el usuario por comentarios y adjuntos.
- El **administrador** gestiona usuarios y roles, asigna/reasigna tickets,
  administra un tablero kanban de tareas internas, consulta métricas y el
  historial completo, y mantiene la base de conocimiento.

Notificaciones in-app (campana) y por correo acompañan cada evento relevante:
asignación, cambio de estado, comentarios y cierre.

---

## 2. Arquitectura

```
┌─────────────┐      HTTPS       ┌──────────────────┐
│  Navegador  │ ───────────────► │  Render (Node.js)│
│  (PWA)      │ ◄─────────────── │  Express + estáticos
└─────────────┘                  └────────┬─────────┘
                                          │ supabase-js
                                          ▼
                              ┌─────────────────────────┐
                              │   Supabase              │
                              │   PostgreSQL + Storage  │
                              │   (bucket privado)      │
                              └─────────────────────────┘
                                          ▲
                              ┌───────────┴─────┐
                              │  Brevo REST API │  correos
                              │  (SMTP bloqueado│  transaccionales
                              │   en Render)    │
                              └─────────────────┘
```

- **Frontend:** HTML/CSS/JS estáticos servidos por el mismo Express — sin
  framework. Componentes compartidos por inyección (`comentarios.js`,
  `cambiarPassword.js`, `authFetch.js`, `responsive.js`, `pwa.js`).
- **Backend:** API REST Express. Todo el acceso a DB y Storage se hace con la
  `service_role` key de Supabase — el navegador nunca toca la DB directamente.
- **PWA:** `manifest.webmanifest` + `sw.js` (service worker). Estrategia:
  `/api` nunca se cachea; HTML/CSS/JS *network-first*; `/images` *cache-first*.
  `CACHE_VERSION` se incrementa en cada deploy que cambie estáticos.

---

## 3. Stack

| Capa | Tecnología |
|---|---|
| Backend | Node.js 24, Express 4 |
| DB | Supabase (PostgreSQL) vía `@supabase/supabase-js` |
| Storage | Supabase Storage (bucket `ticket-adjuntos`, privado) |
| Auth | JWT (`jsonwebtoken`, 12h) + bcrypt (`bcryptjs`) |
| Subidas | `multer` en memoria (nada toca disco) |
| Correos | Brevo REST API (`emailService.js`) |
| Rate limit | `express-rate-limit` (30 req/15min en `/api/auth`) |
| Deploy | Render (free tier) + dominio propio + SSL |
| Keep-alive | GitHub Action cada 10min → `/api/health` |

---

## 4. Estructura de Carpetas

```
GESOTEC/
├── index.html                # Login
├── manifest.webmanifest      # PWA manifest
├── sw.js                     # Service worker
├── html/                     # 22 páginas por rol (Admin*/Tec*/User*)
├── css/                      # layout + página + compartidos
├── js/                       # lógica por página + compartidos
├── images/                   # logo e iconos PWA
├── backend/
│   ├── server.js             # Express: estáticos + /api/*
│   ├── config/supabase.js    # cliente service_role
│   ├── middleware/auth.js    # verificarToken + requireRole
│   ├── routes/               # auth, users, tickets, tareas,
│   │                         # notificaciones, metricas,
│   │                         # baseConocimiento, aiSearch
│   ├── services/emailService.js
│   └── supabase/             # migraciones SQL
├── scripts/                  # utilidades (sync base conocimiento)
└── docs/                     # esta documentación + capturas
```

Convenciones relevantes (ver `AGENTS.md`):

- `responsive.css` es siempre el **último** `<link>` de cada página.
- Clases de componentes compartidos van prefijadas (`tc-` comentarios,
  `cp-` cambio de contraseña) para no colisionar con CSS de página.
- El sidebar móvil usa la clase `sidebar-open` (no `open`).

---

## 5. Modelo de Datos

| Tabla | Propósito | Columnas clave |
|---|---|---|
| `usuarios` | Cuentas y roles | email único, password_hash, rol (`admin`/`tecnico`/`usuario`), activo, telefono, departamento, id_empleado, fecha_ingreso, turno |
| `tickets` | Solicitudes de soporte | usuario_id, tecnico_id (nullable), estado, prioridad, asunto, descripcion, calificacion (1-5), fechas |
| `tareas` | Tablero kanban admin | estado (columna), asignado, fechas |
| `notificaciones` | Campana in-app | usuario_id, tipo, titulo, mensaje, ticket_id, leida |
| `ticket_comentarios` | Hilo de seguimiento | ticket_id, usuario_id, mensaje, fecha_creacion |
| `ticket_adjuntos` | Metadatos de archivos | ticket_id, usuario_id, comentario_id, nombre_archivo, ruta_storage, mime_type, tamano |
| `password_reset_tokens` | Recuperación | token **hasheado** (SHA-256), expira_en (1h), usado |
| `base_conocimiento` | Artículos FAQ | titulo, contenido, categoria |

Notas:

- `ticket_comentarios` y `ticket_adjuntos` tienen `ON DELETE CASCADE` al
  ticket; RLS habilitado sin políticas → solo accesibles con service_role.
- Storage `ticket-adjuntos`: bucket **privado**, 5MB máx. Descarga solo por
  URLs firmadas de 1 hora generadas por el backend.
- Todas las columnas de fecha son `TIMESTAMPTZ` (migración
  `fix_timestamptz.sql` corrigió columnas naive que desfasaban la hora 6h).

---

## 6. API REST

Todas las rutas bajo `/api` requieren `Authorization: Bearer <JWT>` salvo
`/api/auth/*` (login, register, forgot/reset password) y `/api/health`.

### Auth (`/api/auth`, con rate limit)

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/register` | Alta de usuario (rol usuario por defecto) |
| POST | `/login` | Devuelve `{user, token, redirect}` |
| POST | `/forgot-password` | Genera token de recuperación + email |
| POST | `/reset-password` | Canjea token (un solo uso, 1h) |
| POST | `/change-password` | Verifica actual con bcrypt, cambia |

### Tickets (`/api/tickets`)

| Método | Ruta | Permiso | Descripción |
|---|---|---|---|
| GET | `/` | admin | Todos los tickets |
| POST | `/` | dueño | Crear ticket (estado Abierto) |
| GET | `/usuario/:id` | propio/admin | Tickets del usuario |
| GET | `/tecnico/:id` | propio/admin | Tickets del técnico |
| GET | `/:id` | dueño/técnico asignado/admin | Detalle con nombres |
| GET | `/:id/comentarios` | idem | Hilo con adjuntos + URLs firmadas |
| POST | `/:id/comentarios` | idem | Comentar + notificar a la otra parte |
| POST | `/:id/adjuntos` | idem | Upload (multer 5MB, whitelist MIME) |
| PUT | `/:id` | por campo | Actualizar (ver reglas abajo) |
| GET | `/usuario/:id/estadisticas` | propio | Conteos por estado |
| GET | `/tecnico/:id/actividades-recientes` | propio/admin | Últimos resueltos |

Reglas en `PUT /:id`:

- `tecnico_id` → solo admin (asignar/reasignar)
- `estado = 'Cerrado'` → **solo el dueño del ticket** (o admin), y solo si
  el estado actual es `Resuelto`. El técnico propone; el usuario cierra.
- Otros estados → admin/técnico
- `calificacion` → no técnico
- Todo cambio de estado notifica: al dueño si lo cambió otro, **al técnico**
  si el dueño cerró su ticket. Emails al dueño vía Brevo.

### Usuarios (`/api/users`, solo admin)

`GET /` lista · `GET /tecnicos` · `GET /:id` · `POST /` crear ·
`PUT /:id` editar (nombre, apellido, telefono, departamento, rol, activo,
id_empleado, fecha_ingreso, turno) · `DELETE /:id`

### Tareas (`/api/tareas`, kanban admin)

CRUD estándar: `GET /`, `GET /:id`, `POST /`, `PUT /:id` (incluye `estado`
para mover de columna), `DELETE /:id`.

### Notificaciones (`/api/notificaciones`)

`GET /usuario/:id` · `GET /usuario/:id/no-leidas` ·
`GET /usuario/:id/contador` (badge) · `POST /` ·
`PUT /:id/marcar-leida` · `PUT /usuario/:id/marcar-todas-leidas` ·
`DELETE /:id`

### Métricas (`/api/metricas`, solo admin)

`/kpis` · `/volumen` · `/clasificacion` · `/tecnicos` · `/estado` ·
`/departamento` · `/tecnico/:id/calificacion` · `/tecnico/:id/estadisticas`

### Base de conocimiento (`/api/base-conocimiento`)

`GET /` · `GET /:id` · `GET /buscar/:termino` · `POST /` · `PUT /:id` ·
`DELETE /:id` (escritura: admin; lectura: autenticado)

### Búsqueda IA (`/api/ai-search`)

`POST /buscar` (Cohere), `GET /categorias`, `GET /estado`, `POST /recargar`

---

## 7. Autenticación y Autorización

1. `POST /login` verifica bcrypt y firma JWT con
   `{id, email, rol, nombre}`, 12h de expiración.
2. El frontend guarda `gesotec_token` + `gesotec_user` en localStorage.
3. `authFetch.js` intercepta `fetch` y agrega el header a toda llamada
   `/api`; ante un 401 limpia la sesión y redirige al login.
4. `middleware/auth.js`: `verificarToken` decodifica el JWT en `req.user`;
   `requireRole('admin')` restringe rutas enteras.
5. Los endpoints de tickets verifican además **pertenencia**: el usuario solo
   ve sus tickets; el técnico solo los asignados a él (helper
   `ticketConPermiso`, reutilizado por comentarios y adjuntos).

---

## 8. Flujo de Notificaciones

```
Evento (asignar ticket / cambiar estado / comentar / cerrar)
        │
        ├─► INSERT notificaciones (leida=false)
        │      └─► Badge "contador" en campana; click abre detalle del ticket
        │
        └─► enviarEmail*() (Brevo, en segundo plano, no bloquea)
```

- Al comentar/adjuntar: se notifica a la **otra parte** (dueño ↔ técnico
  asignado). Admin como tercero también notifica al dueño.
- Al cerrar el ticket el dueño no se notifica a sí mismo — el aviso va
  **al técnico** ("confirmó la solución y cerró el ticket").
- El dropdown muestra fecha/hora real (no relativa) y etiquetas de tipo
  legibles. "Marcar todas como leídas" oculta el badge (contador = 0).

---

## 9. Seguridad

| Medida | Implementación |
|---|---|
| Contraseñas | bcrypt costo 10, nunca devueltas al cliente |
| JWT | 12h, verificado en cada request protegida |
| Reset tokens | SHA-256 hasheado en DB, expira 1h, single-use, se invalidan anteriores |
| Rate limiting | 30 intentos/15min en `/api/auth` (fuerza bruta) |
| Permisos por campo | PUT tickets valida quién cambia qué |
| Adjuntos | Whitelist MIME (imágenes/PDF/txt/doc), 5MB, memoria, bucket privado, URLs firmadas 1h |
| XSS | `escapeHtml` en todo innerHTML de datos de usuario |
| RLS | Tablas sensibles sin políticas públicas |
| Secrets | `.env` fuera del repo (`.gitignore`); env vars en Render |
| HTTPS | SSL del dominio (Render/Namecheap) |

---

## 10. Correos (Brevo)

`backend/services/emailService.js` usa la **REST API de Brevo**
(`BREVO_API_KEY`) porque Render free bloquea puertos SMTP salientes
(25/465/587). SMTP nodemailer queda solo para desarrollo local.

Plantillas: ticket asignado, ticket actualizado (estado), recuperación de
contraseña. Todas se envían en segundo plano — un fallo de email nunca
rompe la operación principal.

---

## 11. PWA

- `manifest.webmanifest`: nombre, `display: standalone`, theme `#1976d2`,
  iconos 192/512 (`any` transparente + `maskable` fondo blanco) y
  apple-touch.
- `sw.js`: `CACHE_VERSION = 'gesotec-vN'` — **incrementar en cada deploy
  que cambie estáticos**, de lo contrario los clientes sirven versiones
  viejas.
- `js/pwa.js` registra el SW en todas las páginas; metas iOS en `<head>`.

---

## 12. Responsive

- `css/responsive.css` (media queries) + `js/responsive.js` (hamburguesa,
  sidebar off-canvas con clase `sidebar-open`, overlay).
- Grillas a 1 columna, tablas con scroll horizontal interno, tablero
  kanban con columnas al 82% del ancho.
- Verificado en ~393px (iPhone 16) en las 19 páginas con layout.

---

## 13. Despliegue

- **Servicio:** Render Web Service `gesotec` (free tier) desde rama `main`.
- **Dominio:** `gesotec.branforgedev.com` (CNAME Namecheap →
  `gesotec.onrender.com`), SSL automático.
- **Env vars en Render:** `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `BREVO_API_KEY`, `PORT`,
  `NODE_ENV`, `COHERE_API_KEY`.
- **Keep-alive:** `.github/workflows/keepalive.yml` → `GET /api/health`
  cada 10min (evita cold start de Render y que Supabase free duerma el
  proyecto — el endpoint hace un query real a la DB).
- **Deploy:** push a `main` → ~3-4min. `railway.json` ya no aplica
  (plataforma anterior).

### Migraciones SQL pendientes manuales

Los archivos en `backend/supabase/` se corren una vez en el SQL Editor de
Supabase: `create_password_reset_table.sql`, `create_ticket_comentarios.sql`,
`create_ticket_adjuntos.sql`, `fix_timestamptz.sql`.

---

## 14. Inventario de Páginas

| Rol | Página | Descripción |
|---|---|---|
| Público | `index.html` | Login |
| Público | `RecuperarPassword.html` | Solicitar enlace de recuperación |
| Público | `ResetPassword.html` | Nueva contraseña con `?token=` |
| Admin | `AdminPerfil.html` | Dashboard: KPIs, accesos |
| Admin | `AdminGestionUsuarios.html` | Lista, editar, activar/desactivar |
| Admin | `AdminNuevoUsuario.html` | Alta con rol y datos laborales |
| Admin | `AdminEditarUsuario.html` | Edición precargada + estado activo |
| Admin | `AdminTicketsAsignados.html` | Asignar/reasignar técnico |
| Admin | `AdminHistorialTickets.html` | Todos los tickets + detalle |
| Admin | `AdminMetricas.html` | Gráficas y KPIs |
| Admin | `AdminTableroTareas.html` | Kanban interno (drag&drop) |
| Admin | `AdminNuevaTarea.html` | Crear tarea del tablero |
| Admin | `AdminBaseConocimiento.html` | CRUD artículos |
| Técnico | `TecPerfil.html` | Dashboard + notificaciones |
| Técnico | `TecMisTickets.html` | Asignados + cambio de estado |
| Técnico | `TecHistorialTickets.html` | Su historial + detalle |
| Técnico | `TecVerPerfil.html` | Datos + actividad reciente |
| Técnico | `TecBaseConocimiento.html` | Lectura de artículos |
| Usuario | `UserPerfil.html` | Dashboard + tickets activos + notifs |
| Usuario | `UserCrearTicket.html` | Form con zona de adjuntos |
| Usuario | `UserHistorialTickets.html` | Sus tickets + detalle/calificar/cerrar |
| Usuario | `UserVerPerfil.html` | Datos de cuenta |
| Usuario | `UserBaseConocimiento.html` | Lectura de artículos |

Todas las páginas con layout comparten: header con logo, sidebar con iconos
SVG, menú de usuario con "Cambiar Contraseña" (inyectado por
`cambiarPassword.js`), y modal de detalle de ticket con hilo de comentarios
(inyectado por `comentarios.js` donde aplica).

---

## 15. Limitaciones Conocidas

- Sin notificaciones push (solo in-app + email). El admin no tiene campana
  en su dashboard (gestiona desde las pantallas de tickets).
- Los adjuntos se limitan a 5MB y tipos seguros (decisión de free tier).
- `alert()`/`confirm()` nativos en lugar de toasts (funcional, mejorable).
- Los tokens JWT no se revocan individualmente antes de expirar.
