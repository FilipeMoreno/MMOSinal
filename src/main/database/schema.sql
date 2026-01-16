-- Songs table - armazena as músicas de cada pasta
CREATE TABLE IF NOT EXISTS songs (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    title TEXT NOT NULL,
    folder TEXT NOT NULL CHECK(folder IN ('sinal', 'oracao', 'hinos', 'entrada', 'especiais', 'emergencia')),
    duration INTEGER DEFAULT 0, -- em segundos
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Schedules table - agendamentos de sinais
CREATE TABLE IF NOT EXISTS schedules (
    id TEXT PRIMARY KEY,
    day_of_week INTEGER NOT NULL CHECK(day_of_week >= 0 AND day_of_week <= 6), -- 0=domingo, 6=sábado
    time TEXT NOT NULL, -- formato HH:MM (24h)
    folder TEXT NOT NULL CHECK(folder IN ('sinal', 'oracao', 'hinos', 'entrada', 'especiais', 'emergencia')),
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
    details TEXT, -- informações adicionais como email do usuário, erro, etc.
    FOREIGN KEY (schedule_id) REFERENCES schedules (id)
);

-- Shortcuts table - atalhos configuráveis de teclado
CREATE TABLE IF NOT EXISTS shortcuts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    key_combination TEXT NOT NULL UNIQUE, -- ex: "F1", "Ctrl+1", "Alt+F1"
    song_id TEXT,
    folder TEXT CHECK(folder IN ('sinal', 'oracao', 'hinos', 'entrada', 'especiais', 'emergencia')),
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (song_id) REFERENCES songs (id) ON DELETE SET NULL
);


-- Indexes para melhor performance
CREATE INDEX IF NOT EXISTS idx_schedules_day_time ON schedules(day_of_week, time);
CREATE INDEX IF NOT EXISTS idx_songs_folder ON songs(folder);
CREATE INDEX IF NOT EXISTS idx_execution_log_executed_at ON execution_log(executed_at);
CREATE INDEX IF NOT EXISTS idx_shortcuts_key_combination ON shortcuts(key_combination);
CREATE INDEX IF NOT EXISTS idx_shortcuts_active ON shortcuts(is_active);
CREATE INDEX IF NOT EXISTS idx_shortcuts_order ON shortcuts(display_order);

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
    ('auto_backup_interval', '24'), -- horas
    ('first_run_done', '0');

-- Atalhos padrão
INSERT OR IGNORE INTO shortcuts (id, name, description, key_combination, folder, display_order, is_active) VALUES 
    ('shortcut_f1', 'Hino Nacional', 'Toca o hino nacional brasileiro', 'F1', 'hinos', 1, 1),
    ('shortcut_f2', 'Hino do Colégio', 'Toca o hino do colégio', 'F2', 'hinos', 2, 1),
    ('shortcut_f3', 'Fundo Oração', 'Inicia música de fundo para oração', 'F3', 'oracao', 3, 1),
    ('shortcut_f4', 'Sinal Manual', 'Toca sinal manualmente', 'F4', 'sinal', 4, 1),
    ('shortcut_f5', 'Entrada', 'Música de entrada dos alunos', 'F5', 'entrada', 5, 1),
    ('shortcut_f6', 'Especiais', 'Músicas para ocasiões especiais', 'F6', 'especiais', 6, 1);