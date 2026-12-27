const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const supabase = require('../config/supabase');
const { enviarEmailRecuperacion } = require('../services/emailService');
const { JWT_SECRET, verificarToken } = require('../middleware/auth');

// Registro de usuario
router.post('/register', async (req, res) => {
    try {
        const { email, password, nombre, apellido, telefono, departamento } = req.body;

        // Validaciones
        if (!email || !password || !nombre || !apellido) {
            return res.status(400).json({ error: 'Faltan campos requeridos' });
        }

        // El registro público siempre crea usuarios normales;
        // roles elevados solo los asigna un admin desde /api/users
        const rolFinal = 'usuario';

        // Verificar si el email ya existe
        const { data: existingUser } = await supabase
            .from('usuarios')
            .select('email')
            .eq('email', email)
            .single();

        if (existingUser) {
            return res.status(400).json({ error: 'El email ya está registrado' });
        }

        // Hashear contraseña
        const saltRounds = 10;
        const password_hash = await bcrypt.hash(password, saltRounds);

        // Insertar usuario
        const { data: newUser, error } = await supabase
            .from('usuarios')
            .insert({
                email,
                password_hash,
                nombre,
                apellido,
                rol: rolFinal,
                telefono: telefono || null,
                departamento: departamento || null
            })
            .select()
            .single();

        if (error) {
            console.error('Error al crear usuario:', error);
            return res.status(500).json({ error: 'Error al crear usuario' });
        }

        // No devolver el hash de contraseña
        const { password_hash: _, ...userWithoutPassword } = newUser;

        res.status(201).json({ 
            message: 'Usuario creado exitosamente',
            user: userWithoutPassword 
        });

    } catch (error) {
        console.error('Error en registro:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validaciones
        if (!email || !password) {
            return res.status(400).json({ error: 'Email y contraseña requeridos' });
        }

        // Buscar usuario por email (incluyendo nuevos campos)
        const { data: user, error } = await supabase
            .from('usuarios')
            .select('id, email, nombre, apellido, rol, telefono, departamento, id_empleado, fecha_ingreso, turno, activo, fecha_creacion, ultima_sesion, password_hash')
            .eq('email', email)
            .single();

        if (error || !user) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        // Verificar si el usuario está activo
        if (!user.activo) {
            return res.status(403).json({ error: 'Usuario desactivado' });
        }

        // Verificar contraseña
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        // Actualizar última sesión
        await supabase
            .from('usuarios')
            .update({ ultima_sesion: new Date().toISOString() })
            .eq('id', user.id);

        // No devolver el hash de contraseña
        const { password_hash: _, ...userWithoutPassword } = user;

        // Determinar página de redirección según rol
        const redirectMap = {
            'admin': 'html/AdminPerfil.html',
            'tecnico': 'html/TecPerfil.html',
            'usuario': 'html/UserPerfil.html'
        };

        // Emitir token JWT
        const token = jwt.sign(
            { id: user.id, email: user.email, rol: user.rol, nombre: user.nombre },
            JWT_SECRET,
            { expiresIn: '12h' }
        );

        res.json({
            message: 'Login exitoso',
            user: userWithoutPassword,
            redirect: redirectMap[user.rol],
            token
        });

    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Solicitar recuperación de contraseña
router.post('/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ error: 'Email requerido' });
        }

        // Buscar usuario
        const { data: user } = await supabase
            .from('usuarios')
            .select('id, nombre, apellido, email, activo')
            .eq('email', email)
            .single();

        // Responder igual exista o no, para no filtrar emails registrados
        if (!user || !user.activo) {
            return res.json({ message: 'Si el correo está registrado, recibirás un enlace de recuperación' });
        }

        // Invalidar tokens anteriores del usuario
        await supabase
            .from('password_reset_tokens')
            .update({ usado: true })
            .eq('usuario_id', user.id)
            .eq('usado', false);

        // Generar token seguro (se guarda el hash, no el token plano)
        const token = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
        const expiraEn = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hora

        const { error: tokenError } = await supabase
            .from('password_reset_tokens')
            .insert({
                usuario_id: user.id,
                token_hash: tokenHash,
                expira_en: expiraEn
            });

        if (tokenError) {
            console.error('Error al guardar token:', tokenError);
            return res.status(500).json({ error: 'Error al procesar la solicitud' });
        }

        // Enviar email en segundo plano (no bloquea la respuesta)
        enviarEmailRecuperacion(user.email, `${user.nombre} ${user.apellido || ''}`, token)
            .then(r => console.log('Resultado email recuperación:', r))
            .catch(e => console.error('Error email recuperación:', e));

        res.json({ message: 'Si el correo está registrado, recibirás un enlace de recuperación' });

    } catch (error) {
        console.error('Error en forgot-password:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Restablecer contraseña con token
router.post('/reset-password', async (req, res) => {
    try {
        const { token, password } = req.body;

        if (!token || !password) {
            return res.status(400).json({ error: 'Token y contraseña requeridos' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
        }

        // Buscar token por su hash
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

        const { data: resetToken, error: tokenError } = await supabase
            .from('password_reset_tokens')
            .select('id, usuario_id, expira_en, usado')
            .eq('token_hash', tokenHash)
            .eq('usado', false)
            .single();

        if (tokenError || !resetToken) {
            return res.status(400).json({ error: 'El enlace es inválido o ya fue utilizado' });
        }

        if (new Date(resetToken.expira_en) < new Date()) {
            return res.status(400).json({ error: 'El enlace ha expirado. Solicita uno nuevo' });
        }

        // Actualizar contraseña
        const passwordHash = await bcrypt.hash(password, 10);

        const { error: updateError } = await supabase
            .from('usuarios')
            .update({ password_hash: passwordHash })
            .eq('id', resetToken.usuario_id);

        if (updateError) {
            console.error('Error al actualizar contraseña:', updateError);
            return res.status(500).json({ error: 'Error al actualizar la contraseña' });
        }

        // Marcar token como usado
        await supabase
            .from('password_reset_tokens')
            .update({ usado: true })
            .eq('id', resetToken.id);

        res.json({ message: 'Contraseña actualizada exitosamente' });

    } catch (error) {
        console.error('Error en reset-password:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Cambiar contraseña estando autenticado (requiere la contraseña actual)
router.post('/change-password', verificarToken, async (req, res) => {
    try {
        const { passwordActual, passwordNueva } = req.body;

        if (!passwordActual || !passwordNueva) {
            return res.status(400).json({ error: 'Debes indicar la contraseña actual y la nueva' });
        }

        if (passwordNueva.length < 6) {
            return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres' });
        }

        const { data: user, error } = await supabase
            .from('usuarios')
            .select('id, password_hash')
            .eq('id', req.user.id)
            .single();

        if (error || !user) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        const valida = await bcrypt.compare(passwordActual, user.password_hash);
        if (!valida) {
            return res.status(401).json({ error: 'La contraseña actual es incorrecta' });
        }

        const passwordHash = await bcrypt.hash(passwordNueva, 10);

        const { error: updateError } = await supabase
            .from('usuarios')
            .update({ password_hash: passwordHash })
            .eq('id', user.id);

        if (updateError) {
            console.error('Error al cambiar contraseña:', updateError);
            return res.status(500).json({ error: 'Error al actualizar la contraseña' });
        }

        res.json({ message: 'Contraseña actualizada exitosamente' });

    } catch (error) {
        console.error('Error en change-password:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

module.exports = router;
