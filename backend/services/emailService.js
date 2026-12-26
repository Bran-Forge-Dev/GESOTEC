const nodemailer = require('nodemailer');
require('dotenv').config();

// Configuración del transporter de Nodemailer
// Soporta variables genéricas EMAIL_* (Brevo, Resend, Gmail, etc.)
// con fallback a MAILTRAP_* para compatibilidad
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || process.env.MAILTRAP_HOST || 'live.smtp.mailtrap.io',
    port: parseInt(process.env.EMAIL_PORT || process.env.MAILTRAP_PORT || '587'),
    auth: {
        user: process.env.EMAIL_USER || process.env.MAILTRAP_USER || 'api',
        pass: process.env.EMAIL_PASS || process.env.MAILTRAP_PASS || ''
    }
});

const EMAIL_FROM = process.env.EMAIL_FROM || '"GESOTEC - Soporte Técnico" <noreply@branforgedev.com>';
const APP_URL = process.env.APP_URL || 'https://gesotec.branforgedev.com';

// Parsea "Nombre <correo@dominio.com>" a { name, email }
function parseSender(from) {
    const match = from.match(/^\s*"?([^"<]*)?"?\s*<([^>]+)>\s*$/);
    if (!match) return { email: from };
    return { name: match[1].trim() || undefined, email: match[2] };
}

// Envía email: usa la API REST de Brevo si hay BREVO_API_KEY
// (Render bloquea puertos SMTP salientes: 25, 465, 587).
// Si no hay key, usa SMTP con nodemailer (desarrollo local).
async function sendEmail({ to, toName, subject, html }) {
    const apiKey = process.env.BREVO_API_KEY;

    if (apiKey) {
        const response = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
                'api-key': apiKey,
                'Content-Type': 'application/json',
                'accept': 'application/json'
            },
            body: JSON.stringify({
                sender: parseSender(EMAIL_FROM),
                to: [{ email: to, name: toName || to }],
                subject,
                htmlContent: html
            })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(JSON.stringify(data));
        return { messageId: data.messageId };
    }

    return transporter.sendMail({ from: EMAIL_FROM, to, subject, html });
}

/**
 * Enviar email de notificación de ticket asignado
 * @param {string} toEmail - Email del destinatario
 * @param {string} toName - Nombre del destinatario
 * @param {Object} ticket - Datos del ticket
 */
async function enviarEmailTicketAsignado(toEmail, toName, ticket) {
    try {
        const mailOptions = {
            subject: `Nuevo Ticket Asignado #${ticket.id} - ${ticket.asunto}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <div style="background: linear-gradient(135deg, #1976d2, #1565c0); color: white; padding: 20px; border-radius: 8px 8px 0 0;">
                        <h2 style="margin: 0;">🎫 Nuevo Ticket Asignado</h2>
                    </div>
                    <div style="background: #f5f5f5; padding: 20px; border-radius: 0 0 8px 8px;">
                        <p style="margin: 0 0 10px 0;">Hola <strong>${toName}</strong>,</p>
                        <p style="margin: 0 0 10px 0;">Se te ha asignado un nuevo ticket en el sistema GESOTEC:</p>
                        
                        <div style="background: white; padding: 15px; border-left: 4px solid #1976d2; margin: 15px 0;">
                            <p style="margin: 5px 0;"><strong>ID:</strong> #${ticket.id}</p>
                            <p style="margin: 5px 0;"><strong>Asunto:</strong> ${ticket.asunto}</p>
                            <p style="margin: 5px 0;"><strong>Prioridad:</strong> ${ticket.prioridad}</p>
                            <p style="margin: 5px 0;"><strong>Estado:</strong> ${ticket.estado}</p>
                            <p style="margin: 5px 0;"><strong>Descripción:</strong></p>
                            <p style="margin: 5px 0; color: #666;">${ticket.descripcion}</p>
                        </div>
                        
                        <p style="margin: 15px 0 10px 0;">Por favor, revisa el ticket y actualiza su estado según corresponda.</p>
                        
                        <div style="text-align: center; margin: 20px 0;">
                            <a href="${APP_URL}/html/TecMisTickets.html" 
                               style="background: #1976d2; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                                Ver Ticket en GESOTEC
                            </a>
                        </div>
                        
                        <p style="margin: 20px 0 0 0; font-size: 12px; color: #999;">
                            Este es un mensaje automático de GESOTEC. Por favor no respondas a este email.
                        </p>
                    </div>
                </div>
            `
        };

        const info = await sendEmail({ to: toEmail, toName, ...mailOptions });
        console.log('Email enviado:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Error al enviar email:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Enviar email de actualización de ticket
 * @param {string} toEmail - Email del destinatario
 * @param {string} toName - Nombre del destinatario
 * @param {Object} ticket - Datos del ticket
 */
async function enviarEmailTicketActualizado(toEmail, toName, ticket) {
    try {
        const mailOptions = {
            subject: `Actualización de Ticket #${ticket.id} - ${ticket.asunto}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <div style="background: linear-gradient(135deg, #ff9800, #f57c00); color: white; padding: 20px; border-radius: 8px 8px 0 0;">
                        <h2 style="margin: 0;">📝 Actualización de Ticket</h2>
                    </div>
                    <div style="background: #f5f5f5; padding: 20px; border-radius: 0 0 8px 8px;">
                        <p style="margin: 0 0 10px 0;">Hola <strong>${toName}</strong>,</p>
                        <p style="margin: 0 0 10px 0;">El ticket #${ticket.id} ha sido actualizado:</p>
                        
                        <div style="background: white; padding: 15px; border-left: 4px solid #ff9800; margin: 15px 0;">
                            <p style="margin: 5px 0;"><strong>Nuevo Estado:</strong> ${ticket.estado}</p>
                            <p style="margin: 5px 0;"><strong>Asunto:</strong> ${ticket.asunto}</p>
                        </div>
                        
                        <div style="text-align: center; margin: 20px 0;">
                            <a href="${APP_URL}/html/UserHistorialTickets.html" 
                               style="background: #ff9800; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                                Ver Ticket en GESOTEC
                            </a>
                        </div>
                    </div>
                </div>
            `
        };

        const info = await sendEmail({ to: toEmail, toName, ...mailOptions });
        console.log('Email enviado:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Error al enviar email:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Enviar email de recuperación de contraseña
 * @param {string} toEmail - Email del destinatario
 * @param {string} toName - Nombre del destinatario
 * @param {string} resetToken - Token de recuperación (sin hashear)
 */
async function enviarEmailRecuperacion(toEmail, toName, resetToken) {
    try {
        const resetUrl = `${APP_URL}/html/ResetPassword.html?token=${resetToken}`;

        const mailOptions = {
            subject: 'Recuperación de Contraseña - GESOTEC',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <div style="background: linear-gradient(135deg, #1976d2, #1565c0); color: white; padding: 20px; border-radius: 8px 8px 0 0;">
                        <h2 style="margin: 0;">🔐 Recuperación de Contraseña</h2>
                    </div>
                    <div style="background: #f5f5f5; padding: 20px; border-radius: 0 0 8px 8px;">
                        <p style="margin: 0 0 10px 0;">Hola <strong>${toName}</strong>,</p>
                        <p style="margin: 0 0 10px 0;">Recibimos una solicitud para restablecer la contraseña de tu cuenta en GESOTEC.</p>

                        <div style="text-align: center; margin: 25px 0;">
                            <a href="${resetUrl}"
                               style="background: #1976d2; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                                Restablecer Contraseña
                            </a>
                        </div>

                        <p style="margin: 15px 0 10px 0; font-size: 13px; color: #666;">
                            Este enlace expira en <strong>1 hora</strong> y solo puede usarse una vez.
                        </p>
                        <p style="margin: 0 0 10px 0; font-size: 13px; color: #666;">
                            Si no solicitaste este cambio, puedes ignorar este correo. Tu contraseña actual seguirá siendo válida.
                        </p>

                        <p style="margin: 20px 0 0 0; font-size: 12px; color: #999;">
                            Este es un mensaje automático de GESOTEC. Por favor no respondas a este email.
                        </p>
                    </div>
                </div>
            `
        };

        const info = await sendEmail({ to: toEmail, toName, ...mailOptions });
        console.log('Email de recuperación enviado:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Error al enviar email de recuperación:', error);
        return { success: false, error: error.message };
    }
}

module.exports = {
    enviarEmailTicketAsignado,
    enviarEmailTicketActualizado,
    enviarEmailRecuperacion
};
