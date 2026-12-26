const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'gesotec_dev_secret_cambiar_en_produccion';

if (!process.env.JWT_SECRET) {
    console.warn('ADVERTENCIA: JWT_SECRET no está configurado, usando valor de desarrollo');
}

// Verifica el token JWT del header Authorization: Bearer <token>
function verificarToken(req, res, next) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
        return res.status(401).json({ error: 'Token de autenticación requerido' });
    }

    try {
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch {
        return res.status(401).json({ error: 'Token inválido o expirado' });
    }
}

// Restringe el acceso a roles específicos
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.rol)) {
            return res.status(403).json({ error: 'No tienes permisos para esta acción' });
        }
        next();
    };
}

module.exports = { verificarToken, requireRole, JWT_SECRET };
