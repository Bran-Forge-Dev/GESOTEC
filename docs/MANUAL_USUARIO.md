# GESOTEC — Manual de Usuario

**Sistema de Gestión de Soporte Técnico**
https://gesotec.branforgedev.com

GESOTEC permite reportar problemas técnicos mediante *tickets*, darles
seguimiento con comentarios y adjuntos, y resolverlos de forma organizada.
El sistema tiene **tres roles**: Usuario (reporta), Técnico (atiende) y
Administrador (supervisa).

> Tip: GESOTEC es una PWA — puedes instalarla como app desde el navegador
> (icono de instalación en la barra de direcciones, o "Agregar a pantalla
> de inicio" en el celular).

---

## 1. Acceso al Sistema

### 1.1 Iniciar sesión

![Login](screenshots/00-login.png)

1. Ingresa tu **correo** y **contraseña** proporcionados por el administrador.
2. Presiona **Iniciar Sesión** — serás dirigido al panel de tu rol.

### 1.2 Recuperar contraseña

![Recuperar](screenshots/00b-recuperar.png)

Si olvidaste tu contraseña, desde el login presiona **¿Olvidaste tu
contraseña?**, escribe tu correo y recibirás un enlace (válido 1 hora, de un
solo uso) para crear una nueva.

### 1.3 Cambiar contraseña (estando dentro)

En el **menú del avatar** (esquina superior derecha) selecciona **Cambiar
Contraseña**. En las páginas "Ver Perfil" también hay un botón directo.

![Menú de usuario](screenshots/adm-02-menu-usuario.png)

Escribe tu contraseña actual, la nueva (mínimo 6 caracteres) y confírmala.

### 1.4 Notificaciones

![Notificaciones](screenshots/usr-02-notificaciones.png)

La **campana** (técnico y usuario) muestra avisos de: ticket asignado, cambio
de estado, nuevo comentario y cierre. El número indica las no leídas.

- Click en una notificación → abre el **detalle del ticket** relacionado.
- **Marcar todas como leídas** limpia el contador.

---

## 2. Manual del Usuario

### 2.1 Panel principal

![Panel usuario](screenshots/usr-01-dashboard.png)

Al entrar verás tu panel con tus tickets activos recientes y acceso rápido
a crear tickets, la base de conocimiento y tu perfil.

### 2.2 Crear un ticket

![Crear ticket](screenshots/usr-03-crear-ticket.png)

1. Menú lateral → **Crear Ticket**.
2. Escribe el **asunto** (corto y claro) y la **descripción** del problema.
3. Elige la **prioridad**: Baja, Media, Alta o Crítica.
4. (Opcional) Adjunta una **captura del error**: haz click en la zona
   punteada o arrastra el archivo. Acepta imágenes, PDF, txt y Word,
   hasta 5MB.
5. Presiona **Crear Ticket**. El ticket nace en estado **Abierto**.

### 2.3 Ver tus tickets (Historial)

![Historial usuario](screenshots/usr-04-historial.png)

Menú → **Historial de Tickets**: todos tus tickets con su estado actual.
Puedes filtrar por estado y buscar por asunto o ID. Click en **Ver** para
abrir el detalle.

### 2.4 Detalle del ticket: comentarios, calificar y cerrar

![Detalle usuario](screenshots/usr-05-detalle-ticket.png)

En el detalle puedes:

- **Comentar**: escribe en el cuadro de abajo para dar contexto o responder
  al técnico. Con el **clip 📎** puedes adjuntar evidencias adicionales
  (capturas, PDFs). El técnico recibe una notificación.
- **Calificar al técnico**: cuando el ticket está *Resuelto*, selecciona
  de 1 a 5 estrellas y presiona **Enviar Calificación**.
- **Cerrar el ticket**: solo tú puedes cerrarlo. Cuando el técnico lo marca
  como *Resuelto* aparece el botón **Confirmar y Cerrar Ticket** — úsalo
  cuando verifiques que el problema quedó resuelto.

### 2.5 Tu perfil

![Ver perfil](screenshots/usr-06-ver-perfil.png)

Menú → **Ver Perfil**: tus datos de cuenta, y el botón de cambio de
contraseña.

### 2.6 Base de conocimiento

![Conocimiento](screenshots/usr-07-conocimiento.png)

Artículos de autoayuda con soluciones a problemas comunes — consúltalos
antes de crear un ticket.

---

## 3. Manual del Técnico

### 3.1 Panel principal

![Panel técnico](screenshots/tec-01-dashboard.png)

Tu panel muestra tus tickets asignados y estadísticas de tu desempeño
(tickets resueltos, calificación promedio).

### 3.2 Tickets asignados

![Mis tickets](screenshots/tec-03-mis-tickets.png)

Menú → **Tickets Asignados**: los tickets que el administrador te asignó,
con filtro por estado. Click en **Ver Detalles**.

### 3.3 Trabajar un ticket

![Detalle técnico](screenshots/tec-04-detalle-ticket.png)

En el detalle:

- **Cambiar Estado**: elige el nuevo estado en el selector. Los estados
  disponibles son **Abierto → En Proceso → Resuelto**.
  - Marca **En Proceso** cuando comiences a atenderlo.
  - Marca **Resuelto** cuando hayas terminado — el usuario será quien lo
    cierre tras validar tu trabajo.
- **Comentarios**: comunica avances o pide información al usuario. Puedes
  adjuntar archivos con el clip 📎. El usuario recibe notificación.

> El estado **Cerrado** no aparece para ti: es decisión del usuario.

### 3.4 Tu historial

![Historial técnico](screenshots/tec-05-historial.png)

Todos los tickets que has atendido, con filtro por estado y buscador.
El detalle muestra el hilo de comentarios completo y la calificación
recibida.

### 3.5 Tu perfil y actividad

![Ver perfil técnico](screenshots/tec-06-ver-perfil.png)

Tus datos laborales, tu calificación promedio y tu actividad reciente
(tickets resueltos).

### 3.6 Base de conocimiento

![Conocimiento técnico](screenshots/tec-07-conocimiento.png)

Artículos de referencia para diagnosticar y resolver problemas frecuentes.

---

## 4. Manual del Administrador

### 4.1 Panel de control

![Dashboard admin](screenshots/adm-01-dashboard.png)

El panel del administrador muestra indicadores generales (tickets por
estado, usuarios, técnicos) y accesos a todas las funciones de gestión.

### 4.2 Gestión de usuarios

![Gestión usuarios](screenshots/adm-04-gestion-usuarios.png)

Menú → **Gestión de Usuarios**: lista completa con rol y estado.

- **Nuevo usuario** → formulario de alta:

![Nuevo usuario](screenshots/adm-05-nuevo-usuario.png)

  Completa datos personales, correo, contraseña inicial, **rol**
  (usuario/técnico/admin) y datos laborales (ID empleado, departamento,
  turno, fecha de ingreso).

- **Editar** (icono lápiz): abre el formulario precargado donde puedes
  cambiar datos y **activar/desactivar** la cuenta.

### 4.3 Asignar tickets

![Tickets asignados](screenshots/adm-07-tickets-asignados.png)

Menú → **Tickets Asignados**: todos los tickets pendientes de asignación
o reasignación. Click en **Ver Detalles**:

![Asignar](screenshots/adm-08-detalle-asignacion.png)

Elige el técnico en el selector y confirma. El técnico y el usuario
reciben notificación in-app y el usuario también correo.

### 4.4 Historial completo de tickets

![Historial admin](screenshots/adm-09-historial.png)

Todos los tickets del sistema, con filtros por estado/búsqueda. El detalle
muestra datos completos y el **hilo de comentarios** entre usuario y
técnico:

![Detalle admin](screenshots/adm-10-detalle-ticket.png)

### 4.5 Métricas

![Métricas](screenshots/adm-11-metricas.png)

Panel estadístico: KPIs generales, volumen de tickets, clasificación por
prioridad/estado, desempeño por técnico (incluida calificación promedio) y
distribución por departamento.

### 4.6 Tablero de tareas (Kanban)

![Tablero](screenshots/adm-06-tablero-tareas.png)

Tablero interno de la organización para tareas que no son tickets:
arrastra las tarjetas entre columnas para cambiar su estado.

![Nueva tarea](screenshots/adm-13-nueva-tarea.png)

**Nueva Tarea** crea una tarjeta asignándola a un responsable.

### 4.7 Base de conocimiento

![Conocimiento admin](screenshots/adm-12-conocimiento.png)

A diferencia de técnico/usuario (que solo leen), aquí puedes **crear,
editar y eliminar** artículos de la base de conocimiento.

---

## 5. Ciclo Completo de un Ticket

```
1. USUARIO crea ticket ──────────────── estado: ABIERTO
   (asunto, descripción, prioridad, adjunto opcional)

2. ADMIN asigna técnico ─────────────── notificación a técnico y usuario
   (desde Tickets Asignados)

3. TÉCNICO atiende ──────────────────── estado: EN PROCESO
   (comentarios y adjuntos van y vienen con notificaciones)

4. TÉCNICO termina ──────────────────── estado: RESUELTO
   (notifica al usuario)

5. USUARIO valida ───────────────────── califica ★1-5 y CIERRA el ticket
   (el técnico recibe aviso del cierre)
```

| Quién puede | Abierto | En Proceso | Resuelto | Cerrado |
|---|:--:|:--:|:--:|:--:|
| Técnico pone | ✓ | ✓ | ✓ | — |
| Usuario pone | — | — | — | ✓ (solo desde Resuelto) |
| Admin pone | ✓ | ✓ | ✓ | ✓ |

---

## 6. Preguntas Frecuentes

**No veo el botón para cerrar mi ticket.**
Solo aparece cuando el técnico lo marcó como *Resuelto*. Si aún está
Abierto o En Proceso, el técnico sigue trabajando en él.

**¿Puedo adjuntar varios archivos?**
Sí — uno por comentario. En cada respuesta del hilo puedes adjuntar un
archivo distinto (máx 5MB cada uno).

**¿Por qué un PDF no me deja subirlo?**
Verifica que no pase de 5MB y que sea un tipo permitido (imagen, PDF,
txt, doc/docx).

**¿Las notificaciones me llegan al correo?**
Los eventos principales sí (asignación y cambios de estado de tus tickets).
Los comentarios se avisan por la campana.

**Olvidé mi contraseña.**
En el login usa "¿Olvidaste tu contraseña?" — el enlace llega a tu correo
y dura 1 hora.

**¿Puedo usarlo desde el celular?**
Sí, toda la app es responsive e instalable como PWA desde el navegador
móvil.
