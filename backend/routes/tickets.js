const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const { requireRole } = require('../middleware/auth');
const { enviarEmailTicketAsignado, enviarEmailTicketActualizado } = require('../services/emailService');
const multer = require('multer');

// Adjuntos: en memoria, máx 5MB, solo tipos seguros.
// El archivo nunca toca disco — se sube directo al bucket privado.
const uploadAdjunto = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const permitidos = [
            'image/png', 'image/jpeg', 'image/gif', 'image/webp',
            'application/pdf', 'text/plain',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];
        cb(null, permitidos.includes(file.mimetype));
    }
});

// Envuelve multer para responder JSON limpio ante error de tamaño/tipo
function subirAdjunto(req, res, next) {
    uploadAdjunto.single('archivo')(req, res, (err) => {
        if (err) {
            const msg = err.code === 'LIMIT_FILE_SIZE'
                ? 'El archivo supera el máximo de 5MB'
                : 'Tipo de archivo no permitido (imágenes, PDF, txt, doc/docx)';
            return res.status(400).json({ error: msg });
        }
        next();
    });
}

// Obtener todos los tickets (solo admin)
router.get('/', requireRole('admin'), async (req, res) => {
    try {
        const { data: tickets, error } = await supabase
            .from('tickets')
            .select(`
                *,
                usuarios!tickets_usuario_id_fkey (nombre, apellido),
                tecnico:usuarios!tickets_tecnico_id_fkey (nombre, apellido)
            `)
            .order('fecha_creacion', { ascending: false });

        if (error) {
            console.error('Error al obtener tickets:', error);
            return res.status(500).json({ error: 'Error al obtener tickets' });
        }

        // Formatear los tickets para incluir nombres
        const formattedTickets = tickets.map(ticket => ({
            ...ticket,
            usuario_nombre: ticket.usuarios ? `${ticket.usuarios.nombre} ${ticket.usuarios.apellido || ''}` : 'Usuario',
            tecnico_nombre: ticket.tecnico ? `${ticket.tecnico.nombre} ${ticket.tecnico.apellido || ''}` : null
        }));

        res.json(formattedTickets);

    } catch (error) {
        console.error('Error al obtener tickets:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Crear nuevo ticket
router.post('/', async (req, res) => {
    try {
        const { asunto, descripcion, prioridad, archivo_adjunto } = req.body;

        // Un usuario normal solo crea tickets a su nombre;
        // admin/tecnico pueden especificar usuario_id
        const usuario_id = req.user.rol === 'usuario' ? req.user.id : req.body.usuario_id;

        // Validaciones
        if (!asunto || !descripcion || !usuario_id) {
            return res.status(400).json({ error: 'Faltan campos requeridos' });
        }

        // Insertar ticket
        const { data: newTicket, error } = await supabase
            .from('tickets')
            .insert({
                asunto,
                descripcion,
                prioridad: prioridad || 'Media',
                estado: 'Abierto',
                usuario_id
            })
            .select('id, asunto, descripcion, prioridad, estado, usuario_id, tecnico_id, fecha_creacion, fecha_actualizacion')
            .single();

        if (error) {
            console.error('Error al crear ticket:', error);
            return res.status(500).json({ error: 'Error al crear ticket' });
        }

        res.status(201).json({ 
            message: 'Ticket creado exitosamente',
            ticket: newTicket 
        });

    } catch (error) {
        console.error('Error al crear ticket:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Obtener tickets de un usuario
router.get('/usuario/:usuario_id', async (req, res) => {
    try {
        const { usuario_id } = req.params;

        // Un usuario solo puede ver sus propios tickets
        if (req.user.rol === 'usuario' && req.user.id !== parseInt(usuario_id)) {
            return res.status(403).json({ error: 'No tienes permisos para ver estos tickets' });
        }

        const { data: tickets, error } = await supabase
            .from('tickets')
            .select(`
                *,
                usuarios!tickets_usuario_id_fkey (nombre, apellido),
                tecnico:usuarios!tickets_tecnico_id_fkey (nombre, apellido)
            `)
            .eq('usuario_id', usuario_id)
            .order('fecha_creacion', { ascending: false });

        if (error) {
            console.error('Error al obtener tickets:', error);
            return res.status(500).json({ error: 'Error al obtener tickets' });
        }

        // Formatear los tickets para incluir nombres
        const formattedTickets = tickets.map(ticket => ({
            ...ticket,
            usuario_nombre: ticket.usuarios ? `${ticket.usuarios.nombre} ${ticket.usuarios.apellido || ''}` : 'Usuario',
            tecnico_nombre: ticket.tecnico ? `${ticket.tecnico.nombre} ${ticket.tecnico.apellido || ''}` : null
        }));

        res.json(formattedTickets);

    } catch (error) {
        console.error('Error al obtener tickets:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Obtener tickets de un técnico
router.get('/tecnico/:tecnico_id', async (req, res) => {
    try {
        const { tecnico_id } = req.params;

        // Un técnico solo puede ver sus propios tickets asignados
        if (req.user.rol === 'tecnico' && req.user.id !== parseInt(tecnico_id)) {
            return res.status(403).json({ error: 'No tienes permisos para ver estos tickets' });
        }

        const { data: tickets, error } = await supabase
            .from('tickets')
            .select(`
                *,
                usuarios!tickets_usuario_id_fkey (nombre, apellido),
                tecnico:usuarios!tickets_tecnico_id_fkey (nombre, apellido)
            `)
            .eq('tecnico_id', tecnico_id)
            .order('fecha_creacion', { ascending: false });

        if (error) {
            console.error('Error al obtener tickets:', error);
            return res.status(500).json({ error: 'Error al obtener tickets' });
        }

        // Formatear los tickets para incluir nombres
        const formattedTickets = tickets.map(ticket => ({
            ...ticket,
            usuario_nombre: ticket.usuarios ? `${ticket.usuarios.nombre} ${ticket.usuarios.apellido || ''}` : 'Usuario',
            tecnico_nombre: ticket.tecnico ? `${ticket.tecnico.nombre} ${ticket.tecnico.apellido || ''}` : null
        }));

        res.json(formattedTickets);

    } catch (error) {
        console.error('Error al obtener tickets:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Obtener ticket por ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const { data: ticket, error } = await supabase
            .from('tickets')
            .select(`
                *,
                usuarios!tickets_usuario_id_fkey (nombre, apellido),
                tecnico:usuarios!tickets_tecnico_id_fkey (nombre, apellido)
            `)
            .eq('id', id)
            .single();

        if (error || !ticket) {
            return res.status(404).json({ error: 'Ticket no encontrado' });
        }

        // Un usuario solo puede ver su propio ticket
        if (req.user.rol === 'usuario' && ticket.usuario_id !== req.user.id) {
            return res.status(403).json({ error: 'No tienes permisos para ver este ticket' });
        }
        // Un técnico solo puede ver tickets asignados a él
        if (req.user.rol === 'tecnico' && ticket.tecnico_id !== req.user.id) {
            return res.status(403).json({ error: 'No tienes permisos para ver este ticket' });
        }

        // Formatear el ticket para incluir nombres
        const formattedTicket = {
            ...ticket,
            usuario_nombre: ticket.usuarios ? `${ticket.usuarios.nombre} ${ticket.usuarios.apellido || ''}` : 'Usuario',
            tecnico_nombre: ticket.tecnico ? `${ticket.tecnico.nombre} ${ticket.tecnico.apellido || ''}` : null
        };

        res.json(formattedTicket);

    } catch (error) {
        console.error('Error al obtener ticket:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// --- Comentarios en tickets ---

// Obtiene el ticket verificando acceso (mismo criterio que GET /:id).
// Devuelve el ticket o null tras responder 404/403.
async function ticketConPermiso(req, res, id) {
    const { data: ticket, error } = await supabase
        .from('tickets')
        .select('id, asunto, usuario_id, tecnico_id')
        .eq('id', id)
        .single();

    if (error || !ticket) {
        res.status(404).json({ error: 'Ticket no encontrado' });
        return null;
    }
    if (req.user.rol === 'usuario' && ticket.usuario_id !== req.user.id) {
        res.status(403).json({ error: 'No tienes permisos para ver este ticket' });
        return null;
    }
    if (req.user.rol === 'tecnico' && ticket.tecnico_id !== req.user.id) {
        res.status(403).json({ error: 'No tienes permisos para ver este ticket' });
        return null;
    }
    return ticket;
}

// Listar comentarios de un ticket
router.get('/:id/comentarios', async (req, res) => {
    try {
        const ticket = await ticketConPermiso(req, res, req.params.id);
        if (!ticket) return;

        const { data: comentarios, error } = await supabase
            .from('ticket_comentarios')
            .select(`
                id, mensaje, fecha_creacion, usuario_id,
                usuarios!ticket_comentarios_usuario_id_fkey (nombre, apellido, rol)
            `)
            .eq('ticket_id', req.params.id)
            .order('fecha_creacion', { ascending: true });

        if (error) {
            console.error('Error al obtener comentarios:', error);
            return res.status(500).json({ error: 'Error al obtener comentarios' });
        }

        // Adjuntos ligados a los comentarios, con URL firmada (1h)
        const ids = comentarios.map(c => c.id);
        const { data: adjuntos } = ids.length ? await supabase
            .from('ticket_adjuntos')
            .select('id, comentario_id, nombre_archivo, ruta_storage, mime_type, tamano')
            .in('comentario_id', ids) : { data: [] };

        const firmas = {};
        if (adjuntos && adjuntos.length) {
            const { data: signed } = await supabase.storage
                .from('ticket-adjuntos')
                .createSignedUrls(adjuntos.map(a => a.ruta_storage), 3600);
            if (signed) {
                signed.forEach((s, i) => { firmas[adjuntos[i].ruta_storage] = s.signedUrl; });
            }
        }

        res.json(comentarios.map(c => {
            const adj = (adjuntos || []).find(a => a.comentario_id === c.id);
            return {
                id: c.id,
                mensaje: c.mensaje,
                fecha_creacion: c.fecha_creacion,
                usuario_id: c.usuario_id,
                autor_nombre: c.usuarios ? `${c.usuarios.nombre} ${c.usuarios.apellido || ''}`.trim() : 'Usuario',
                autor_rol: c.usuarios ? c.usuarios.rol : 'usuario',
                adjunto: adj ? {
                    nombre: adj.nombre_archivo,
                    mime: adj.mime_type,
                    tamano: adj.tamano,
                    url: firmas[adj.ruta_storage] || null
                } : null
            };
        }));

    } catch (error) {
        console.error('Error en GET comentarios:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Agregar comentario a un ticket
router.post('/:id/comentarios', async (req, res) => {
    try {
        const { mensaje } = req.body;

        if (!mensaje || !mensaje.trim()) {
            return res.status(400).json({ error: 'El comentario no puede estar vacío' });
        }

        const ticket = await ticketConPermiso(req, res, req.params.id);
        if (!ticket) return;

        const { data: comentario, error } = await supabase
            .from('ticket_comentarios')
            .insert({
                ticket_id: ticket.id,
                usuario_id: req.user.id,
                mensaje: mensaje.trim()
            })
            .select('id, mensaje, fecha_creacion, usuario_id')
            .single();

        if (error) {
            console.error('Error al crear comentario:', error);
            return res.status(500).json({ error: 'Error al crear comentario' });
        }

        // Notificar a la otra parte: si comenta el dueño avisa al técnico
        // asignado; si comenta técnico/admin avisa al dueño del ticket
        const destinatarios = new Set();
        if (req.user.id !== ticket.usuario_id) destinatarios.add(ticket.usuario_id);
        if (ticket.tecnico_id && req.user.id !== ticket.tecnico_id) destinatarios.add(ticket.tecnico_id);

        const preview = mensaje.trim().slice(0, 100);
        for (const dest of destinatarios) {
            const { error: notifError } = await supabase
                .from('notificaciones')
                .insert({
                    usuario_id: dest,
                    tipo: 'ticket_comentario',
                    titulo: `Nuevo comentario en Ticket #${ticket.id}`,
                    mensaje: `${req.user.nombre}: ${preview}`,
                    ticket_id: ticket.id,
                    leida: false
                });
            if (notifError) console.error('Error al notificar comentario:', notifError);
        }

        res.status(201).json({
            ...comentario,
            autor_nombre: req.user.nombre,
            autor_rol: req.user.rol
        });

    } catch (error) {
        console.error('Error en POST comentarios:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Subir adjunto a un ticket (queda ligado a un comentario en el hilo)
// multipart/form-data: archivo (req.file) + mensaje opcional
router.post('/:id/adjuntos', subirAdjunto, async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Archivo requerido o tipo no permitido (imágenes, PDF, txt, doc/docx; máx 5MB)' });
        }

        const ticket = await ticketConPermiso(req, res, req.params.id);
        if (!ticket) return;

        const mensaje = (req.body.mensaje || '').trim();
        const nombreSeguro = req.file.originalname.replace(/[^\w.\- ]/g, '_').slice(-100);
        const ruta = `ticket-${ticket.id}/${Date.now()}-${nombreSeguro}`;

        // 1. Subir al bucket privado
        const { error: upError } = await supabase.storage
            .from('ticket-adjuntos')
            .upload(ruta, req.file.buffer, { contentType: req.file.mimetype });

        if (upError) {
            console.error('Error al subir adjunto a storage:', upError);
            return res.status(500).json({ error: 'Error al subir el archivo' });
        }

        // 2. Crear el comentario ligado al adjunto
        const { data: comentario, error: cError } = await supabase
            .from('ticket_comentarios')
            .insert({
                ticket_id: ticket.id,
                usuario_id: req.user.id,
                mensaje: mensaje || `Adjuntó un archivo: ${req.file.originalname}`
            })
            .select('id, mensaje, fecha_creacion, usuario_id')
            .single();

        if (cError) {
            console.error('Error al crear comentario del adjunto:', cError);
            await supabase.storage.from('ticket-adjuntos').remove([ruta]);
            return res.status(500).json({ error: 'Error al registrar el adjunto' });
        }

        // 3. Registrar el adjunto en la tabla
        const { data: adjunto, error: aError } = await supabase
            .from('ticket_adjuntos')
            .insert({
                ticket_id: ticket.id,
                usuario_id: req.user.id,
                comentario_id: comentario.id,
                nombre_archivo: req.file.originalname,
                ruta_storage: ruta,
                mime_type: req.file.mimetype,
                tamano: req.file.size
            })
            .select('id, nombre_archivo, mime_type, tamano')
            .single();

        if (aError) {
            console.error('Error al registrar adjunto:', aError);
            return res.status(500).json({ error: 'Error al registrar el adjunto' });
        }

        // 4. Notificar a la otra parte (mismo criterio que comentarios)
        const destinatarios = new Set();
        if (req.user.id !== ticket.usuario_id) destinatarios.add(ticket.usuario_id);
        if (ticket.tecnico_id && req.user.id !== ticket.tecnico_id) destinatarios.add(ticket.tecnico_id);

        const preview = mensaje || `Adjuntó el archivo ${req.file.originalname}`;
        for (const dest of destinatarios) {
            const { error: notifError } = await supabase
                .from('notificaciones')
                .insert({
                    usuario_id: dest,
                    tipo: 'ticket_comentario',
                    titulo: `Nuevo comentario en Ticket #${ticket.id}`,
                    mensaje: `${req.user.nombre}: ${preview.slice(0, 100)}`,
                    ticket_id: ticket.id,
                    leida: false
                });
            if (notifError) console.error('Error al notificar adjunto:', notifError);
        }

        // URL firmada para que el autor la vea de inmediato
        const { data: signed } = await supabase.storage
            .from('ticket-adjuntos')
            .createSignedUrl(ruta, 3600);

        res.status(201).json({
            ...comentario,
            autor_nombre: req.user.nombre,
            autor_rol: req.user.rol,
            adjunto: {
                nombre: adjunto.nombre_archivo,
                mime: adjunto.mime_type,
                tamano: adjunto.tamano,
                url: signed ? signed.signedUrl : null
            }
        });

    } catch (error) {
        console.error('Error en POST adjuntos:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Actualizar ticket
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { asunto, descripcion, prioridad, estado, tecnico_id, calificacion } = req.body;

        console.log('Actualizando ticket ID:', id);
        console.log('Datos recibidos:', { asunto, descripcion, prioridad, estado, tecnico_id, calificacion });

        // Verificar que el ticket existe y obtener datos actuales
        const { data: existingTicket, error: checkError } = await supabase
            .from('tickets')
            .select('*')
            .eq('id', id)
            .single();

        if (checkError || !existingTicket) {
            console.error('Ticket no encontrado:', checkError);
            return res.status(404).json({ error: 'Ticket no encontrado' });
        }

        // Reglas por rol sobre qué campos puede modificar cada quien
        if (tecnico_id !== undefined && req.user.rol !== 'admin') {
            return res.status(403).json({ error: 'Solo un admin puede asignar técnicos' });
        }
        if (estado !== undefined) {
            const esDueno = req.user.id === existingTicket.usuario_id;
            if (estado === 'Cerrado') {
                // El técnico propone 'Resuelto'; solo el dueño valida y cierra
                // (o un admin, que puede cerrar cualquier ticket)
                if (req.user.rol !== 'admin' && !esDueno) {
                    return res.status(403).json({ error: 'Solo el usuario que creó el ticket puede cerrarlo' });
                }
                if (existingTicket.estado !== 'Resuelto' && req.user.rol !== 'admin') {
                    return res.status(400).json({ error: 'Solo se puede cerrar un ticket marcado como Resuelto' });
                }
            } else if (!['admin', 'tecnico'].includes(req.user.rol)) {
                return res.status(403).json({ error: 'No tienes permisos para cambiar el estado' });
            }
        }
        if (calificacion !== undefined && req.user.rol === 'tecnico') {
            return res.status(403).json({ error: 'Los técnicos no pueden calificar tickets' });
        }

        // Construir objeto de actualización solo con campos proporcionados
        const updateData = {};
        if (asunto !== undefined) updateData.asunto = asunto;
        if (descripcion !== undefined) updateData.descripcion = descripcion;
        if (prioridad !== undefined) updateData.prioridad = prioridad;
        if (estado !== undefined) updateData.estado = estado;
        if (tecnico_id !== undefined) updateData.tecnico_id = tecnico_id;
        if (calificacion !== undefined) updateData.calificacion = calificacion;
        updateData.fecha_actualizacion = new Date().toISOString();

        console.log('Datos a actualizar:', updateData);

        const { data: updatedTicket, error } = await supabase
            .from('tickets')
            .update(updateData)
            .eq('id', id)
            .select()
            .single();

        if (error) {
            console.error('Error al actualizar ticket:', error);
            return res.status(500).json({ error: 'Error al actualizar ticket', details: error.message });
        }

        console.log('Ticket actualizado exitosamente:', updatedTicket);

        // Si se asignó un técnico nuevo, enviar email y crear notificación
        if (tecnico_id !== undefined && tecnico_id !== existingTicket.tecnico_id) {
            console.log('Asignando técnico nuevo. tecnico_id:', tecnico_id, 'tecnico anterior:', existingTicket.tecnico_id);
            try {
                // Obtener datos del técnico
                const { data: tecnico, error: tecnicoError } = await supabase
                    .from('usuarios')
                    .select('nombre, apellido, email')
                    .eq('id', tecnico_id)
                    .single();

                console.log('Datos del técnico:', tecnico, 'Error:', tecnicoError);

                if (!tecnicoError && tecnico) {
                    // Crear notificación en la base de datos
                    const { error: notifError } = await supabase
                        .from('notificaciones')
                        .insert({
                            usuario_id: tecnico_id,
                            tipo: 'ticket_asignado',
                            titulo: `Nuevo Ticket Asignado #${updatedTicket.id}`,
                            mensaje: `Se te ha asignado el ticket: ${updatedTicket.asunto}`,
                            ticket_id: updatedTicket.id,
                            leida: false
                        });

                    if (notifError) {
                        console.error('Error al crear notificación:', notifError);
                    } else {
                        console.log('Notificación creada exitosamente para técnico:', tecnico_id);
                    }

                    // Notificar al usuario que abrió el ticket qué técnico lo atenderá
                    const nombreTecnico = `${tecnico.nombre} ${tecnico.apellido || ''}`.trim();
                    const { error: notifUsuarioError } = await supabase
                        .from('notificaciones')
                        .insert({
                            usuario_id: existingTicket.usuario_id,
                            tipo: 'ticket_asignado',
                            titulo: `Técnico asignado a tu Ticket #${updatedTicket.id}`,
                            mensaje: `Tu ticket "${updatedTicket.asunto}" fue asignado al técnico ${nombreTecnico}`,
                            ticket_id: updatedTicket.id,
                            leida: false
                        });

                    if (notifUsuarioError) {
                        console.error('Error al crear notificación para usuario:', notifUsuarioError);
                    } else {
                        console.log('Notificación creada exitosamente para usuario:', existingTicket.usuario_id);
                    }

                    // Enviar email al técnico en segundo plano (no bloquea la respuesta)
                    enviarEmailTicketAsignado(
                        tecnico.email,
                        `${tecnico.nombre} ${tecnico.apellido || ''}`,
                        updatedTicket
                    )
                        .then(r => console.log('Resultado de envío de email:', r))
                        .catch(e => console.error('Error al enviar email al técnico:', e));
                } else {
                    console.error('Error al obtener datos del técnico:', tecnicoError);
                }
            } catch (emailError) {
                console.error('Error al enviar email o crear notificación:', emailError);
                // No fallar la actualización si el email falla
            }
        } else {
            console.log('No se asignó técnico nuevo o el técnico es el mismo');
        }

        // Si el estado cambió, enviar email de actualización al usuario
        if (estado !== undefined && estado !== existingTicket.estado) {
            console.log('Estado cambió. Nuevo estado:', estado, 'Estado anterior:', existingTicket.estado);
            try {
                // Si el dueño cerró su ticket, avisar al técnico asignado;
                // cualquier otro cambio de estado avisa al dueño
                const cerroDueno = estado === 'Cerrado' && req.user.id === existingTicket.usuario_id;
                const notificarA = cerroDueno ? existingTicket.tecnico_id : existingTicket.usuario_id;

                if (notificarA) {
                    // Obtener datos del usuario a notificar
                    const { data: usuario, error: usuarioError } = await supabase
                        .from('usuarios')
                        .select('nombre, apellido, email')
                        .eq('id', notificarA)
                        .single();

                    console.log('Datos del usuario:', usuario, 'Error:', usuarioError);

                    if (!usuarioError && usuario) {
                        // Crear notificación en la base de datos
                        const { error: notifError } = await supabase
                            .from('notificaciones')
                            .insert({
                                usuario_id: notificarA,
                                tipo: 'ticket_actualizado',
                                titulo: `Ticket #${updatedTicket.id} ${cerroDueno ? 'Cerrado' : 'Actualizado'}`,
                                mensaje: cerroDueno
                                    ? `${req.user.nombre} confirmó la solución y cerró el ticket`
                                    : `El estado de tu ticket ha cambiado a: ${estado}`,
                                ticket_id: updatedTicket.id,
                                leida: false
                            });

                        if (notifError) {
                            console.error('Error al crear notificación:', notifError);
                        } else {
                            console.log('Notificación creada exitosamente para usuario:', notificarA);
                        }

                        // Email solo al dueño (el técnico se entera por la campana)
                        if (!cerroDueno) {
                            enviarEmailTicketActualizado(
                                usuario.email,
                                `${usuario.nombre} ${usuario.apellido || ''}`,
                                updatedTicket
                            )
                                .then(r => console.log('Resultado de envío de email de actualización:', r))
                                .catch(e => console.error('Error al enviar email de actualización:', e));
                        }
                    } else {
                        console.error('Error al obtener datos del usuario:', usuarioError);
                    }
                }
            } catch (emailError) {
                console.error('Error al enviar email de actualización:', emailError);
                // No fallar la actualización si el email falla
            }
        } else {
            console.log('No cambió el estado');
        }

        res.json({
            message: 'Ticket actualizado exitosamente',
            ticket: updatedTicket
        });

    } catch (error) {
        console.error('Error al actualizar ticket:', error);
        res.status(500).json({ error: 'Error interno del servidor', details: error.message });
    }
});

// Obtener estadísticas de tickets de un usuario
router.get('/usuario/:usuario_id/estadisticas', async (req, res) => {
    try {
        const { usuario_id } = req.params;

        if (req.user.rol === 'usuario' && req.user.id !== parseInt(usuario_id)) {
            return res.status(403).json({ error: 'No tienes permisos para ver estas estadísticas' });
        }

        // Obtener todos los tickets del usuario
        const { data: tickets, error } = await supabase
            .from('tickets')
            .select('*')
            .eq('usuario_id', usuario_id);

        if (error) {
            console.error('Error al obtener tickets:', error);
            return res.status(500).json({ error: 'Error al obtener tickets' });
        }

        // Calcular estadísticas
        const ticketsTotales = tickets.length;
        const ticketsEnProceso = tickets.filter(t => t.estado === 'En Proceso').length;
        const ticketsCompletados = tickets.filter(t => t.estado === 'Cerrado' || t.estado === 'Resuelto').length;

        res.json({
            tickets_totales: ticketsTotales,
            tickets_en_proceso: ticketsEnProceso,
            tickets_completados: ticketsCompletados
        });

    } catch (error) {
        console.error('Error al obtener estadísticas:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Obtener actividades recientes de un técnico (tickets resueltos)
router.get('/tecnico/:tecnico_id/actividades-recientes', async (req, res) => {
    try {
        const { tecnico_id } = req.params;

        if (req.user.rol === 'tecnico' && req.user.id !== parseInt(tecnico_id)) {
            return res.status(403).json({ error: 'No tienes permisos para ver estas actividades' });
        }

        // Obtener tickets resueltos por el técnico
        const { data: tickets, error } = await supabase
            .from('tickets')
            .select('*')
            .eq('tecnico_id', tecnico_id)
            .in('estado', ['Cerrado', 'Resuelto'])
            .order('fecha_actualizacion', { ascending: false })
            .limit(5);

        if (error) {
            console.error('Error al obtener actividades recientes:', error);
            return res.status(500).json({ error: 'Error al obtener actividades recientes' });
        }

        res.json(tickets);

    } catch (error) {
        console.error('Error al obtener actividades recientes:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

module.exports = router;
