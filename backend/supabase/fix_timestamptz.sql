-- Corregir columnas TIMESTAMP (sin zona) a TIMESTAMPTZ (con zona).
-- Sin el marcador de zona, el navegador interpretaba la hora UTC como
-- hora local (6h de desfase en Mexico).
-- Correr en Supabase SQL Editor una sola vez.
-- La conversion interpreta los valores existentes como UTC (timezone de
-- Supabase = UTC), que es justo como se guardaron.

ALTER TABLE notificaciones
    ALTER COLUMN fecha_creacion TYPE TIMESTAMPTZ;

ALTER TABLE password_reset_tokens
    ALTER COLUMN expira_en TYPE TIMESTAMPTZ,
    ALTER COLUMN fecha_creacion TYPE TIMESTAMPTZ;

ALTER TABLE tareas
    ALTER COLUMN fecha_creacion TYPE TIMESTAMPTZ,
    ALTER COLUMN fecha_actualizacion TYPE TIMESTAMPTZ,
    ALTER COLUMN fecha_completacion TYPE TIMESTAMPTZ;
