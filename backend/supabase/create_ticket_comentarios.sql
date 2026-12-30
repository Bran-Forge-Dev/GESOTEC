-- Tabla de comentarios/seguimiento en tickets
-- Correr en Supabase SQL Editor

CREATE TABLE IF NOT EXISTS ticket_comentarios (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    mensaje TEXT NOT NULL,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comentarios_ticket ON ticket_comentarios(ticket_id);
CREATE INDEX IF NOT EXISTS idx_comentarios_fecha ON ticket_comentarios(fecha_creacion);

-- RLS: sin políticas = solo accesible con service_role (el backend).
-- El frontend nunca toca la tabla directamente.
ALTER TABLE ticket_comentarios ENABLE ROW LEVEL SECURITY;
