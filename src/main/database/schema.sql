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
    type TEXT NOT NULL CHECK(type IN ('scheduled', 'manual', 'hymn', 'license_activation', 'login')),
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

-- License info table - informações de licenciamento local
CREATE TABLE IF NOT EXISTS license_info (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    device_id TEXT NOT NULL,
    license_key TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('active', 'expired', 'trial', 'inactive')),
    expires_at DATETIME NOT NULL,
    activated_at DATETIME NOT NULL,
    trial_started_at DATETIME,
    trial_ends_at DATETIME,
    features TEXT NOT NULL, -- JSON string array
    last_validation DATETIME NOT NULL,
    offline_valid_until DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Cloud backups table - metadados de backups na nuvem
CREATE TABLE IF NOT EXISTS cloud_backups (
    id TEXT PRIMARY KEY,
    cloud_key TEXT NOT NULL UNIQUE, -- chave no R2
    file_name TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    upload_date DATETIME NOT NULL,
    backup_hash TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('uploaded', 'failed', 'deleted')) DEFAULT 'uploaded',
    error_message TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Security log table - registro de eventos de segurança
CREATE TABLE IF NOT EXISTS security_log (
    id TEXT PRIMARY KEY,
    event_type TEXT NOT NULL CHECK(event_type IN ('license_tampering', 'license_validation_failure', 'time_manipulation', 'trial_abuse')),
    device_id TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    details TEXT,
    previous_status TEXT,
    current_status TEXT,
    ip_address TEXT,
    user_agent TEXT,
    severity TEXT NOT NULL CHECK(severity IN ('low', 'medium', 'high', 'critical')) DEFAULT 'medium'
);

-- Indexes para melhor performance
CREATE INDEX IF NOT EXISTS idx_schedules_day_time ON schedules(day_of_week, time);
CREATE INDEX IF NOT EXISTS idx_songs_folder ON songs(folder);
CREATE INDEX IF NOT EXISTS idx_execution_log_executed_at ON execution_log(executed_at);
CREATE INDEX IF NOT EXISTS idx_shortcuts_key_combination ON shortcuts(key_combination);
CREATE INDEX IF NOT EXISTS idx_shortcuts_active ON shortcuts(is_active);
CREATE INDEX IF NOT EXISTS idx_shortcuts_order ON shortcuts(display_order);
CREATE INDEX IF NOT EXISTS idx_license_info_device_id ON license_info(device_id);
CREATE INDEX IF NOT EXISTS idx_license_info_status ON license_info(status);
CREATE INDEX IF NOT EXISTS idx_cloud_backups_upload_date ON cloud_backups(upload_date);
CREATE INDEX IF NOT EXISTS idx_cloud_backups_status ON cloud_backups(status);
CREATE INDEX IF NOT EXISTS idx_security_log_timestamp ON security_log(timestamp);
CREATE INDEX IF NOT EXISTS idx_security_log_device_id ON security_log(device_id);
CREATE INDEX IF NOT EXISTS idx_security_log_event_type ON security_log(event_type);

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
    ('cloud_backup_enabled', '1'), -- backup automático na nuvem
    ('first_run_done', '0'),
    ('license_status', 'inactive'),
    ('trial_shown', '0');

-- Atalhos padrão
INSERT OR IGNORE INTO shortcuts (id, name, description, key_combination, folder, display_order, is_active) VALUES 
    ('shortcut_f1', 'Hino Nacional', 'Toca o hino nacional brasileiro', 'F1', 'hinos', 1, 1),
    ('shortcut_f2', 'Hino do Colégio', 'Toca o hino do colégio', 'F2', 'hinos', 2, 1),
    ('shortcut_f3', 'Fundo Oração', 'Inicia música de fundo para oração', 'F3', 'oracao', 3, 1),
    ('shortcut_f4', 'Sinal Manual', 'Toca sinal manualmente', 'F4', 'sinal', 4, 1),
    ('shortcut_f5', 'Entrada', 'Música de entrada dos alunos', 'F5', 'entrada', 5, 1),
    ('shortcut_f6', 'Especiais', 'Músicas para ocasiões especiais', 'F6', 'especiais', 6, 1);