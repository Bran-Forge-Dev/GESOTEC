const express = require('express');
const cors = require('cors');
const path = require('path');
const { rateLimit } = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const ticketRoutes = require('./routes/tickets');
const tareaRoutes = require('./routes/tareas');
const notificacionRoutes = require('./routes/notificaciones');
const metricasRoutes = require('./routes/metricas');
const baseConocimientoRoutes = require('./routes/baseConocimiento');
const aiSearchRoutes = require('./routes/aiSearch');
const supabase = require('./config/supabase');
const { verificarToken, requireRole } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos del frontend
app.use(express.static(path.join(__dirname, '..')));
app.use('/html', express.static(path.join(__dirname, '../html')));
app.use('/css', express.static(path.join(__dirname, '../css')));
app.use('/js', express.static(path.join(__dirname, '../js')));
app.use('/images', express.static(path.join(__dirname, '../images')));

// Rate limit en endpoints de autenticación (anti fuerza bruta)
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 30,
    message: { error: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.' }
});

// Rutas públicas
app.use('/api/auth', authLimiter, authRoutes);

// Rutas protegidas (requieren JWT)
app.use('/api/users', verificarToken, requireRole('admin'), userRoutes);
app.use('/api/tickets', verificarToken, ticketRoutes);
app.use('/api/tareas', verificarToken, tareaRoutes);
app.use('/api/notificaciones', verificarToken, notificacionRoutes);
app.use('/api/metricas', verificarToken, requireRole('admin'), metricasRoutes);
app.use('/api/base-conocimiento', verificarToken, baseConocimientoRoutes);
app.use('/api/ai-search', verificarToken, aiSearchRoutes);

// Ruta de health check (consulta la DB para mantener Supabase activa)
app.get('/api/health', async (req, res) => {
    const { error } = await supabase
        .from('usuarios')
        .select('id', { count: 'exact', head: true });

    if (error) {
        return res.status(503).json({ status: 'error', message: 'Base de datos no disponible' });
    }
    res.json({ status: 'ok', message: 'GESOTEC Backend funcionando' });
});

// Status público para monitores externos (widget DeskBox, uptime checks).
// Solo conteos agregados — nada de datos sensibles ni por usuario.
app.get('/api/status', async (req, res) => {
    const t0 = Date.now();
    const contar = (filtro) => {
        let q = supabase.from('tickets').select('id', { count: 'exact', head: true });
        if (filtro.estado) q = q.eq('estado', filtro.estado);
        if (filtro.sinTecnico) q = q.is('tecnico_id', null);
        if (filtro.prioridad) q = q.eq('prioridad', filtro.prioridad);
        return q;
    };

    try {
        const [usuarios, tecnicos, abiertos, enProceso, resueltos, cerrados, sinAsignar, ultimo] = await Promise.all([
            supabase.from('usuarios').select('id', { count: 'exact', head: true }).eq('activo', true),
            supabase.from('usuarios').select('id', { count: 'exact', head: true }).eq('rol', 'tecnico').eq('activo', true),
            contar({ estado: 'Abierto' }),
            contar({ estado: 'En Proceso' }),
            contar({ estado: 'Resuelto' }),
            contar({ estado: 'Cerrado' }),
            contar({ sinTecnico: true }).neq('estado', 'Cerrado'),
            supabase.from('tickets').select('fecha_creacion').order('fecha_creacion', { ascending: false }).limit(1)
        ]);

        res.json({
            ok: true,
            time: new Date().toISOString(),
            response_ms: Date.now() - t0,
            db: 'up',
            usuarios_total: usuarios.count ?? 0,
            tecnicos_activos: tecnicos.count ?? 0,
            ultimo_ticket_at: ultimo.data?.[0]?.fecha_creacion ?? null,
            tickets: {
                abiertos: abiertos.count ?? 0,
                en_proceso: enProceso.count ?? 0,
                resueltos: resueltos.count ?? 0,
                cerrados: cerrados.count ?? 0,
                sin_asignar: sinAsignar.count ?? 0
            }
        });
    } catch (error) {
        console.error('Error en /api/status:', error);
        res.status(503).json({
            ok: false,
            time: new Date().toISOString(),
            response_ms: Date.now() - t0,
            db: 'down'
        });
    }
});

// Servir index.html para la ruta raíz
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../index.html'));
});

// Catch-all para SPA (Single Page Application)
app.get('*', (req, res) => {
    // No disfrazar archivos inexistentes de index.html: un 404 real
    // evita que links rotos muestren el login sin estilos
    if (req.path.includes('.') || req.path.startsWith('/api')) {
        return res.status(404).send('Página no encontrada');
    }
    res.sendFile(path.join(__dirname, '../index.html'));
});

// Manejo de errores
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Error interno del servidor' });
});

app.listen(PORT, () => {
    console.log(`Servidor GESOTEC corriendo en puerto ${PORT}`);
});
