-- Tabla de adjuntos en tickets (archivos ligados a comentarios)
-- Correr en Supabase SQL Editor
-- NOTA: el bucket privado 'ticket-adjuntos' ya está creado en Storage
-- (5MB máx, sin acceso público — descarga solo por URLs firmadas).

CREATE TABLE IF NOT EXISTS ticket_adjuntos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    comentario_id BIGINT REFERENCES ticket_comentarios(id) ON DELETE CASCADE,
    nombre_archivo TEXT NOT NULL,
    ruta_storage TEXT NOT NULL,
    mime_type TEXT,
    tamano INTEGER,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_adjuntos_ticket ON ticket_adjuntos(ticket_id);
CREATE INDEX IF NOT EXISTS idx_adjuntos_comentario ON ticket_adjuntos(comentario_id);

-- RLS: sin políticas = solo accesible con service_role (el backend).
ALTER TABLE ticket_adjuntos ENABLE ROW LEVEL SECURITY;
