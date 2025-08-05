-- Songs table - armazena as músicas de cada pasta
CREATE TABLE IF NOT EXISTS songs (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    title TEXT NOT NULL,
    folder TEXT NOT NULL CHECK(folder IN ('sinal', 'oracao', 'hinos', 'entrada', 'especiais')),
    duration INTEGER DEFAULT 0, -- em segundos
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Schedules table - agendamentos de sinais
CREATE TABLE IF NOT EXISTS schedules (
    id TEXT PRIMARY KEY,
    day_of_week INTEGER NOT NULL CHECK(day_of_week >= 0 AND day_of_week <= 6), -- 0=domingo, 6=sábado
    time TEXT NOT NULL, -- formato HH:MM (24h)
    folder TEXT NOT NULL CHECK(folder IN ('sinal', 'oracao', 'hinos', 'entrada', 'especiais')),
    duration_seconds INTEGER DEFAULT 10, -- duração da reprodução em segundos
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Hymns table - hinos especiais (nacional e do colégio)
CREATE TABLE IF NOT EXISTS hymns (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK(type IN ('nacional', 'colegio')),
    filename TEXT NOT NULL,
    title TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Settings table - configurações do sistema
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Execution log table - log de execuções de sinais
CREATE TABLE IF NOT EXISTS execution_log (
    id TEXT PRIMARY KEY,
    schedule_id TEXT, -- pode ser NULL para sinais manuais
    executed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    song_played TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('scheduled', 'manual', 'hymn')),
    FOREIGN KEY (schedule_id) REFERENCES schedules (id)
);

-- Indexes para melhor performance
CREATE INDEX IF NOT EXISTS idx_schedules_day_time ON schedules(day_of_week, time);
CREATE INDEX IF NOT EXISTS idx_songs_folder ON songs(folder);
CREATE INDEX IF NOT EXISTS idx_execution_log_executed_at ON execution_log(executed_at);

-- Migração será feita programaticamente no database.ts

-- Configurações padrão
INSERT OR IGNORE INTO settings (key, value) VALUES 
    ('volume', '80'),
    ('current_song_id', ''),
    ('current_song_position', '0'),
    ('theme', 'light'),
    ('auto_start', '1'),
    ('start_with_windows', '0'),
    ('show_schedule_seeker', '1'),
    ('backup_interval', '7'), -- dias (deprecated)
    ('auto_backup_enabled', '1'),
    ('auto_backup_interval', '24'); -- horas