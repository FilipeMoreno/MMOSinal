const Database = require('better-sqlite3')
import { app } from 'electron'
import { join } from 'path'
import { readFileSync } from 'fs'
import { v4 as uuidv4 } from 'uuid'
import type { Song, Schedule, Hymn, Setting, ExecutionLog, Shortcut } from '../../shared/types'
import { ErrorLogger, createError, ERROR_CODES } from '../../shared/errorCodes'
import { loggingService } from '../services/loggingService'

export class DatabaseManager {
  private db: any
  private isInitialized = false

  constructor() {
    const userDataPath = app.getPath('userData')
    const dbPath = join(userDataPath, 'mmosinal.db')
    
    this.db = new Database(dbPath)
    this.db.pragma('journal_mode = WAL')
    this.db.pragma('foreign_keys = ON')
  }

  async initialize(): Promise<void> {
    try {
      await loggingService.info('Starting database initialization', 'DATABASE')
      
      // Se o banco foi fechado ou não existe, recriar a conexão
      if (!this.isInitialized || !this.db || this.db.open === false) {
        console.log('🔄 Recreating database connection...')
        const userDataPath = app.getPath('userData')
        const dbPath = join(userDataPath, 'mmosinal.db')
        
        this.db = new Database(dbPath)
        this.db.pragma('journal_mode = WAL')
        this.db.pragma('foreign_keys = ON')
        console.log('✅ Database connection recreated')
      }
      
      if (this.isInitialized) {
        console.log('🔄 Database already initialized, skipping schema setup')
        return
      }
      
      // Carrega e executa o schema SQL
      const schemaPath = join(__dirname, 'schema.sql')
      const schema = readFileSync(schemaPath, 'utf-8')
      
      this.db.exec(schema)
      await loggingService.logDatabaseOperation('initialize', 'all_tables', true, { schemaPath })
      
      // Executa migrações
      this.runMigrations()
      
      this.isInitialized = true
      
      ErrorLogger.success('Database initialized successfully', null, 'DatabaseManager.initialize')
      await loggingService.info('Database initialization completed successfully', 'DATABASE')
    } catch (error: any) {
      ErrorLogger.log(ERROR_CODES.DATABASE.CONNECTION.INIT_FAILED, { error: error.message }, 'DatabaseManager.initialize')
      await loggingService.logDatabaseOperation('initialize', 'all_tables', false, { error: error.message })
      throw createError(ERROR_CODES.DATABASE.CONNECTION.INIT_FAILED, { originalError: error.message }, 'DatabaseManager.initialize')
    }
  }

  private runMigrations(): void {
    try {
      // Migração 1: Adicionar coluna duration_seconds à tabela schedules
      const hasColumn = this.checkColumnExists('schedules', 'duration_seconds')
      if (!hasColumn) {
        this.db.exec('ALTER TABLE schedules ADD COLUMN duration_seconds INTEGER DEFAULT 10')
        ErrorLogger.success('Migration: Added duration_seconds column to schedules table', null, 'DatabaseManager.runMigrations')
      }

      // Migração 2: Adicionar suporte para pasta 'emergencia' nas constraints
      this.addEmergencyFolderSupport()
      
      // Migração 3: Criar tabela de atalhos configuráveis
      this.createShortcutsTable()
      
      // Migração 4: Adicionar coluna details à tabela execution_log
      this.addDetailsColumnToExecutionLog()
      
    } catch (error: any) {
      ErrorLogger.warning('Error running migrations', { error: error.message }, 'DatabaseManager.runMigrations')
      // Não lance erro para não quebrar a inicialização
    }
  }

  private checkColumnExists(tableName: string, columnName: string): boolean {
    try {
      const result = this.db.prepare(`PRAGMA table_info(${tableName})`).all()
      return result.some((column: any) => column.name === columnName)
    } catch (error: any) {
      ErrorLogger.warning(`Error checking column ${columnName} in table ${tableName}`, { error: error.message }, 'DatabaseManager.checkColumnExists')
      return false
    }
  }

  private addEmergencyFolderSupport(): void {
    try {
      // Verifica se já foi migrado verificando se existe alguma música na pasta emergencia
      const emergencyCheck = this.db.prepare('SELECT COUNT(*) as count FROM songs WHERE folder = ?').get('emergencia')
      if (emergencyCheck && emergencyCheck.count > 0) {
        // Já foi migrado, não precisa fazer nada
        return
      }

      // Verifica se precisa migrar testando se pode inserir na pasta emergencia
      try {
        const testInsert = this.db.prepare('INSERT INTO songs (id, filename, title, folder, duration, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        testInsert.run('test-emergency-id', 'test.mp3', 'Test Emergency', 'emergencia', 0, new Date().toISOString())
        
        // Se chegou aqui, conseguiu inserir, então remove o teste e está OK
        this.db.prepare('DELETE FROM songs WHERE id = ?').run('test-emergency-id')
        ErrorLogger.success('Emergency folder support already available', null, 'DatabaseManager.addEmergencyFolderSupport')
        return
      } catch (error: any) {
        // Se deu erro, precisa migrar as tabelas
        if (error.code === 'SQLITE_CONSTRAINT_CHECK') {
          this.migrateTablesForEmergency()
        }
      }
    } catch (error: any) {
      ErrorLogger.warning('Error adding emergency folder support', { error: error.message }, 'DatabaseManager.addEmergencyFolderSupport')
    }
  }

  private migrateTablesForEmergency(): void {
    try {
      // Backup dos dados existentes
      const existingSongs = this.db.prepare('SELECT * FROM songs').all()
      const existingSchedules = this.db.prepare('SELECT * FROM schedules').all()

      // Recrear tabela songs com constraint atualizada
      this.db.exec(`
        DROP TABLE IF EXISTS songs_backup;
        CREATE TABLE songs_backup AS SELECT * FROM songs;
        
        DROP TABLE songs;
        
        CREATE TABLE songs (
          id TEXT PRIMARY KEY,
          filename TEXT NOT NULL,
          title TEXT NOT NULL,
          folder TEXT NOT NULL CHECK(folder IN ('sinal', 'oracao', 'hinos', 'entrada', 'especiais', 'emergencia')),
          duration INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `)

      // Recrear tabela schedules com constraint atualizada
      this.db.exec(`
        DROP TABLE IF EXISTS schedules_backup;
        CREATE TABLE schedules_backup AS SELECT * FROM schedules;
        
        DROP TABLE schedules;
        
        CREATE TABLE schedules (
          id TEXT PRIMARY KEY,
          day_of_week INTEGER NOT NULL CHECK(day_of_week >= 0 AND day_of_week <= 6),
          time TEXT NOT NULL,
          folder TEXT NOT NULL CHECK(folder IN ('sinal', 'oracao', 'hinos', 'entrada', 'especiais', 'emergencia')),
          duration_seconds INTEGER DEFAULT 10,
          is_active BOOLEAN DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `)

      // Restaurar dados
      const insertSong = this.db.prepare(`
        INSERT INTO songs (id, filename, title, folder, duration, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `)

      const insertSchedule = this.db.prepare(`
        INSERT INTO schedules (id, day_of_week, time, folder, duration_seconds, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)

      for (const song of existingSongs) {
        insertSong.run(song.id, song.filename, song.title, song.folder, song.duration, song.created_at)
      }

      for (const schedule of existingSchedules) {
        insertSchedule.run(
          schedule.id, 
          schedule.day_of_week, 
          schedule.time, 
          schedule.folder, 
          schedule.duration_seconds || 10,
          schedule.is_active, 
          schedule.created_at
        )
      }

      // Recriar índices
      this.db.exec(`
        CREATE INDEX IF NOT EXISTS idx_schedules_day_time ON schedules(day_of_week, time);
        CREATE INDEX IF NOT EXISTS idx_songs_folder ON songs(folder);
      `)

      // Limpar tabelas de backup
      this.db.exec('DROP TABLE IF EXISTS songs_backup; DROP TABLE IF EXISTS schedules_backup;')

      ErrorLogger.success('Successfully migrated tables to support emergency folder', null, 'DatabaseManager.migrateTablesForEmergency')
    } catch (error: any) {
      ErrorLogger.log('DB-CNX-002', { error: error.message }, 'DatabaseManager.migrateTablesForEmergency')
      throw error
    }
  }

  // Songs operations
  createSong(song: Omit<Song, 'id' | 'created_at'>): Song {
    const id = uuidv4()
    const now = new Date().toISOString()
    
    try {
      loggingService.logDatabaseOperation('create', 'songs', true, { id, filename: song.filename, folder: song.folder })
    } catch (error) {
      // Não quebrar o fluxo principal se o logging falhar
      console.warn('Failed to log database operation:', error)
    }
    
    const stmt = this.db.prepare(`
      INSERT INTO songs (id, filename, title, folder, duration, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    
    stmt.run(id, song.filename, song.title, song.folder, song.duration, now)
    
    // Se havia position_seconds, salva nas settings
    if (song.position_seconds && song.position_seconds > 0) {
      this.setSetting(`song_position_${id}`, song.position_seconds.toString())
    }
    
    return { ...song, id, created_at: now }
  }

  getSongsByFolder(folder: string): Song[] {
    const stmt = this.db.prepare('SELECT * FROM songs WHERE folder = ? ORDER BY title')
    return stmt.all(folder) as Song[]
  }

  updateSongPosition(id: string, position: number): void {
    this.setSetting(`song_position_${id}`, position.toString())
  }

  // Novo sistema: música atual e posição por pasta
  setFolderCurrentSong(folder: string, songId: string, position: number = 0): void {
    this.setSetting(`folder_${folder}_current_song`, songId)
    this.setSetting(`folder_${folder}_position`, position.toString())
  }

  getFolderCurrentSong(folder: string): { songId: string | null; position: number } {
    const songId = this.getSetting(`folder_${folder}_current_song`)
    const position = parseInt(this.getSetting(`folder_${folder}_position`) || '0')
    return { songId, position }
  }

  updateFolderPosition(folder: string, position: number): void {
    this.setSetting(`folder_${folder}_position`, position.toString())
  }

  deleteSong(id: string): void {
    const stmt = this.db.prepare('DELETE FROM songs WHERE id = ?')
    stmt.run(id)
    
    // Remove position_seconds das settings também
    try {
      const deleteStmt = this.db.prepare('DELETE FROM settings WHERE key = ?')
      deleteStmt.run(`song_position_${id}`)
    } catch (error: any) {
      ErrorLogger.warning('Error deleting song position setting', { songId: id, error: error.message }, 'DatabaseManager.deleteSong')
    }
  }

  getSongById(id: string): Song | null {
    const stmt = this.db.prepare('SELECT * FROM songs WHERE id = ?')
    return stmt.get(id) as Song | null
  }

  // Schedules operations
  createSchedule(schedule: Omit<Schedule, 'id' | 'created_at'>): Schedule {
    try {
      // Validate input parameters
      if (typeof schedule.day_of_week !== 'number' || schedule.day_of_week < 0 || schedule.day_of_week > 6) {
        throw createError(ERROR_CODES.SCHEDULER.SYSTEM.INVALID_DAY_OF_WEEK, { day_of_week: schedule.day_of_week }, 'DatabaseManager.createSchedule')
      }
      
      if (!schedule.time || !/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(schedule.time)) {
        throw createError(ERROR_CODES.SCHEDULER.SYSTEM.INVALID_TIME_FORMAT, { time: schedule.time }, 'DatabaseManager.createSchedule')
      }

      if (!schedule.folder) {
        throw createError(ERROR_CODES.DATABASE.CREATE.SCHEDULE_INVALID_PARAMS, { folder: schedule.folder }, 'DatabaseManager.createSchedule')
      }

      const id = uuidv4()
      const now = new Date().toISOString()
      
      const stmt = this.db.prepare(`
        INSERT INTO schedules (id, day_of_week, time, folder, duration_seconds, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      
      stmt.run(id, schedule.day_of_week, schedule.time, schedule.folder, schedule.duration_seconds || 10, schedule.is_active ? 1 : 0, now)
      
      ErrorLogger.success('Schedule created successfully', { id, folder: schedule.folder, time: schedule.time }, 'DatabaseManager.createSchedule')
      return { ...schedule, id, created_at: now }
    } catch (error: any) {
      if (error.code && error.code.startsWith('DB-') || error.code && error.code.startsWith('SCH-')) {
        throw error // Re-throw standardized errors
      }
      ErrorLogger.log(ERROR_CODES.DATABASE.CREATE.SCHEDULE_INVALID_PARAMS, { error: error.message }, 'DatabaseManager.createSchedule')
      throw createError(ERROR_CODES.DATABASE.CREATE.SCHEDULE_INVALID_PARAMS, { originalError: error.message }, 'DatabaseManager.createSchedule')
    }
  }

  getAllSchedules(): Schedule[] {
    const stmt = this.db.prepare('SELECT * FROM schedules ORDER BY day_of_week, time')
    return stmt.all() as Schedule[]
  }

  getActiveSchedules(): Schedule[] {
    const stmt = this.db.prepare('SELECT * FROM schedules WHERE is_active = 1 ORDER BY day_of_week, time')
    return stmt.all() as Schedule[]
  }

  updateSchedule(id: string, updates: Partial<Schedule>): void {
    const fields = Object.keys(updates).filter(key => key !== 'id' && key !== 'created_at')
    if (fields.length === 0) return

    const setClause = fields.map(field => `${field} = ?`).join(', ')
    const values = fields.map(field => {
      const value = updates[field as keyof Schedule]
      // Convert boolean to 0/1 for SQLite
      if (field === 'is_active' && typeof value === 'boolean') {
        return value ? 1 : 0
      }
      return value
    })
    
    const stmt = this.db.prepare(`UPDATE schedules SET ${setClause} WHERE id = ?`)
    stmt.run(...values, id)
  }

  deleteSchedule(id: string): void {
    // First delete related execution logs to avoid foreign key constraint
    const deleteLogsStmt = this.db.prepare('DELETE FROM execution_log WHERE schedule_id = ?')
    deleteLogsStmt.run(id)
    
    // Then delete the schedule
    const deleteScheduleStmt = this.db.prepare('DELETE FROM schedules WHERE id = ?')
    deleteScheduleStmt.run(id)
  }

  // Hymns operations
  createHymn(hymn: Omit<Hymn, 'id' | 'created_at'>): Hymn {
    const id = uuidv4()
    const now = new Date().toISOString()
    
    const stmt = this.db.prepare(`
      INSERT INTO hymns (id, type, filename, title, created_at)
      VALUES (?, ?, ?, ?, ?)
    `)
    
    stmt.run(id, hymn.type, hymn.filename, hymn.title, now)
    
    return { ...hymn, id, created_at: now }
  }

  getHymnByType(type: 'nacional' | 'colegio'): Hymn | null {
    const stmt = this.db.prepare('SELECT * FROM hymns WHERE type = ?')
    return stmt.get(type) as Hymn | null
  }

  getAllHymns(): Hymn[] {
    const stmt = this.db.prepare('SELECT * FROM hymns ORDER BY type')
    return stmt.all() as Hymn[]
  }


  // Execution log operations
  logExecution(log: Omit<ExecutionLog, 'id' | 'executed_at'>): ExecutionLog {
    const id = uuidv4()
    const now = new Date().toISOString()
    
    const stmt = this.db.prepare(`
      INSERT INTO execution_log (id, schedule_id, executed_at, song_played, type)
      VALUES (?, ?, ?, ?, ?)
    `)
    
    stmt.run(id, log.schedule_id || null, now, log.song_played, log.type)
    
    return { ...log, id, executed_at: now }
  }

  getRecentExecutions(limit = 10): ExecutionLog[] {
    const stmt = this.db.prepare(`
      SELECT * FROM execution_log 
      ORDER BY executed_at DESC 
      LIMIT ?
    `)
    return stmt.all(limit) as ExecutionLog[]
  }

  // Settings methods
  getSetting(key: string): string {
    const stmt = this.db.prepare('SELECT value FROM settings WHERE key = ?')
    const result = stmt.get(key) as { value: string } | undefined
    return result?.value || ''
  }

  setSetting(key: string, value: string): void {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO settings (key, value, updated_at)
      VALUES (?, ?, datetime('now'))
    `)
    stmt.run(key, value)
  }

  getAllSettings(): Setting[] {
    const stmt = this.db.prepare('SELECT * FROM settings ORDER BY key')
    return stmt.all() as Setting[]
  }

  resetAllData(): void {
    try {
      // Delete all data from all tables
      this.db.exec(`
        DELETE FROM execution_log;
        DELETE FROM songs;
        DELETE FROM schedules;
        DELETE FROM hymns;
        DELETE FROM settings;
      `)
      
      // Reset auto-increment counters - only if sqlite_sequence table exists
      try {
        // Check if sqlite_sequence table exists
        const sequenceTableExists = this.db.prepare(`
          SELECT name FROM sqlite_master 
          WHERE type='table' AND name='sqlite_sequence'
        `).get()
        
        if (sequenceTableExists) {
          this.db.exec(`
            DELETE FROM sqlite_sequence WHERE name IN ('songs', 'schedules', 'hymns', 'execution_log');
          `)
          console.log('Auto-increment counters reset')
        } else {
          console.log('No auto-increment counters to reset (sqlite_sequence table does not exist)')
        }
      } catch (sequenceError) {
        // Non-critical error - just log it
        console.warn('Could not reset auto-increment counters:', sequenceError)
      }
      
      ErrorLogger.success('All database data has been reset', null, 'DatabaseManager.resetAllData')
    } catch (error: any) {
      ErrorLogger.log(ERROR_CODES.DATABASE.CONNECTION.SQLITE_ERROR, { error: error.message }, 'DatabaseManager.resetAllData')
      throw createError(ERROR_CODES.DATABASE.CONNECTION.SQLITE_ERROR, { originalError: error.message }, 'DatabaseManager.resetAllData')
    }
  }

  // Utility methods for folder management
  deleteFolderDisplaySetting(folderName: string): void {
    try {
      const deleteStmt = this.db.prepare('DELETE FROM settings WHERE key = ?')
      deleteStmt.run(`folder_display_${folderName}`)
    } catch (error: any) {
      ErrorLogger.warning('Error deleting folder display setting', { folderName, error: error.message }, 'DatabaseManager.deleteFolderDisplaySetting')
    }
  }

  updateSongsFolderName(oldName: string, newName: string): void {
    try {
      const updateSongsStmt = this.db.prepare('UPDATE songs SET folder = ? WHERE folder = ?')
      updateSongsStmt.run(newName, oldName)
    } catch (error: any) {
      ErrorLogger.log(ERROR_CODES.DATABASE.UPDATE.SCHEDULE_NOT_FOUND, { oldName, newName, error: error.message }, 'DatabaseManager.updateSongsFolderName')
      throw createError(ERROR_CODES.DATABASE.UPDATE.SCHEDULE_NOT_FOUND, { originalError: error.message }, 'DatabaseManager.updateSongsFolderName')
    }
  }

  private createShortcutsTable(): void {
    try {
      // Verifica se a tabela já existe
      const tableExists = this.db.prepare(`
        SELECT name FROM sqlite_master WHERE type='table' AND name='shortcuts'
      `).get()
      
      if (tableExists) {
        ErrorLogger.success('Shortcuts table already exists', null, 'DatabaseManager.createShortcutsTable')
        
        // Verifica se a coluna display_order existe
        const columns = this.db.prepare(`PRAGMA table_info(shortcuts)`).all()
        const columnExists = columns.find((col: any) => col.name === 'display_order')
        
        if (!columnExists) {
          ErrorLogger.info('Migrating shortcuts table to add display_order column', null, 'DatabaseManager.createShortcutsTable')
          
          try {
            // Backup dos dados existentes
            const existingShortcuts = this.db.prepare('SELECT * FROM shortcuts').all()
            
            // Recria a tabela com a estrutura completa
            this.db.exec(`
              DROP TABLE shortcuts;
              
              CREATE TABLE shortcuts (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT,
                key_combination TEXT NOT NULL UNIQUE,
                song_id TEXT,
                folder TEXT CHECK(folder IN ('sinal', 'oracao', 'hinos', 'entrada', 'especiais', 'emergencia')),
                display_order INTEGER DEFAULT 0,
                is_active BOOLEAN DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (song_id) REFERENCES songs (id) ON DELETE SET NULL
              );
              
              CREATE INDEX IF NOT EXISTS idx_shortcuts_key_combination ON shortcuts(key_combination);
              CREATE INDEX IF NOT EXISTS idx_shortcuts_active ON shortcuts(is_active);
              CREATE INDEX IF NOT EXISTS idx_shortcuts_order ON shortcuts(display_order);
            `)
            
            // Restaura os dados com display_order
            if (existingShortcuts.length > 0) {
              const insertStmt = this.db.prepare(`
                INSERT INTO shortcuts (id, name, description, key_combination, song_id, folder, display_order, is_active, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
              `)
              
              existingShortcuts.forEach((shortcut: any, index: number) => {
                insertStmt.run(
                  shortcut.id,
                  shortcut.name,
                  shortcut.description,
                  shortcut.key_combination,
                  shortcut.song_id,
                  shortcut.folder,
                  index + 1, // display_order
                  shortcut.is_active,
                  shortcut.created_at
                )
              })
              
              ErrorLogger.success('Migrated shortcuts table and restored existing data', null, 'DatabaseManager.createShortcutsTable')
            } else {
              // Adiciona atalhos padrão se não houver dados
              this.addDefaultShortcuts()
            }
            
          } catch (migrationError: any) {
            ErrorLogger.warning('Failed to migrate shortcuts table', { error: migrationError.message }, 'DatabaseManager.createShortcutsTable')
            // Se a migração falhar, tenta apenas adicionar a coluna
            try {
              this.db.exec('ALTER TABLE shortcuts ADD COLUMN display_order INTEGER DEFAULT 0')
              this.db.exec('CREATE INDEX IF NOT EXISTS idx_shortcuts_order ON shortcuts(display_order)')
            } catch (fallbackError: any) {
              ErrorLogger.warning('Fallback migration also failed', { error: fallbackError.message }, 'DatabaseManager.createShortcutsTable')
            }
          }
        }
        
        return
      }
      
      // Cria a tabela de atalhos
      this.db.exec(`
        CREATE TABLE shortcuts (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          key_combination TEXT NOT NULL UNIQUE,
          song_id TEXT,
          folder TEXT CHECK(folder IN ('sinal', 'oracao', 'hinos', 'entrada', 'especiais', 'emergencia')),
          display_order INTEGER DEFAULT 0,
          is_active BOOLEAN DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (song_id) REFERENCES songs (id) ON DELETE SET NULL
        );
        
        CREATE INDEX IF NOT EXISTS idx_shortcuts_key_combination ON shortcuts(key_combination);
        CREATE INDEX IF NOT EXISTS idx_shortcuts_active ON shortcuts(is_active);
        CREATE INDEX IF NOT EXISTS idx_shortcuts_order ON shortcuts(display_order);
      `)
      
      this.addDefaultShortcuts()
      
      ErrorLogger.success('Created shortcuts table with default shortcuts', null, 'DatabaseManager.createShortcutsTable')
    } catch (error: any) {
      ErrorLogger.warning('Error creating shortcuts table', { error: error.message }, 'DatabaseManager.createShortcutsTable')
    }
  }

  private addDefaultShortcuts(): void {
    try {
      // Adiciona atalhos padrão
      const defaultShortcuts = [
        {
          id: 'shortcut_f1',
          name: 'Hino Nacional',
          description: 'Toca o hino nacional brasileiro',
          key_combination: 'F1',
          folder: 'hinos',
          display_order: 1
        },
        {
          id: 'shortcut_f2',
          name: 'Hino do Colégio',
          description: 'Toca o hino do colégio',
          key_combination: 'F2',
          folder: 'hinos',
          display_order: 2
        },
        {
          id: 'shortcut_f3',
          name: 'Fundo Oração',
          description: 'Inicia música de fundo para oração',
          key_combination: 'F3',
          folder: 'oracao',
          display_order: 3
        },
        {
          id: 'shortcut_f4',
          name: 'Sinal Manual',
          description: 'Toca sinal manualmente',
          key_combination: 'F4',
          folder: 'sinal',
          display_order: 4
        },
        {
          id: 'shortcut_f5',
          name: 'Entrada',
          description: 'Música de entrada dos alunos',
          key_combination: 'F5',
          folder: 'entrada',
          display_order: 5
        },
        {
          id: 'shortcut_f6',
          name: 'Especiais',
          description: 'Músicas para ocasiões especiais',
          key_combination: 'F6',
          folder: 'especiais',
          display_order: 6
        }
      ]
      
      const insertShortcut = this.db.prepare(`
        INSERT INTO shortcuts (id, name, description, key_combination, folder, display_order, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 1, datetime('now'))
      `)
      
      for (const shortcut of defaultShortcuts) {
        insertShortcut.run(
          shortcut.id,
          shortcut.name,
          shortcut.description,
          shortcut.key_combination,
          shortcut.folder,
          shortcut.display_order
        )
      }
      
      ErrorLogger.success('Added default shortcuts', null, 'DatabaseManager.addDefaultShortcuts')
    } catch (error: any) {
      ErrorLogger.warning('Error adding default shortcuts', { error: error.message }, 'DatabaseManager.addDefaultShortcuts')
    }
  }

  private addDetailsColumnToExecutionLog(): void {
    try {
      // Verifica se a coluna details já existe
      const hasColumn = this.checkColumnExists('execution_log', 'details')
      if (hasColumn) {
        ErrorLogger.success('details column already exists in execution_log table', null, 'DatabaseManager.addDetailsColumnToExecutionLog')
        return
      }

      // Adiciona a coluna details
      this.db.exec('ALTER TABLE execution_log ADD COLUMN details TEXT')
      
      // Atualiza a constraint para incluir os novos tipos
      this.db.exec(`
        CREATE TABLE execution_log_new (
          id TEXT PRIMARY KEY,
          schedule_id TEXT,
          executed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          song_played TEXT NOT NULL,
          type TEXT NOT NULL CHECK(type IN ('scheduled', 'manual', 'hymn', 'license_activation', 'login')),
          details TEXT,
          FOREIGN KEY (schedule_id) REFERENCES schedules (id)
        )
      `)
      
      // Copia dados existentes
      this.db.exec(`
        INSERT INTO execution_log_new (id, schedule_id, executed_at, song_played, type, details)
        SELECT id, schedule_id, executed_at, song_played, type, NULL FROM execution_log
      `)
      
      // Remove tabela antiga e renomeia a nova
      this.db.exec(`
        DROP TABLE execution_log;
        ALTER TABLE execution_log_new RENAME TO execution_log;
      `)
      
      // Recria o índice
      this.db.exec('CREATE INDEX IF NOT EXISTS idx_execution_log_executed_at ON execution_log(executed_at)')
      
      ErrorLogger.success('Migration: Added details column and updated constraints in execution_log table', null, 'DatabaseManager.addDetailsColumnToExecutionLog')
    } catch (error: any) {
      ErrorLogger.warning('Error adding details column to execution_log', { error: error.message }, 'DatabaseManager.addDetailsColumnToExecutionLog')
    }
  }

  // Shortcuts operations
  getAllShortcuts(): Shortcut[] {
    try {
      // Primeiro tenta com display_order, se falhar usa fallback
      try {
        const stmt = this.db.prepare('SELECT * FROM shortcuts ORDER BY display_order, key_combination')
        return stmt.all()
      } catch (columnError: any) {
        if (columnError.message.includes('display_order')) {
          // Fallback se a coluna display_order não existir ainda
          ErrorLogger.warning('display_order column not found, using fallback query', null, 'DatabaseManager.getAllShortcuts')
          const stmt = this.db.prepare('SELECT * FROM shortcuts ORDER BY key_combination')
          const shortcuts = stmt.all()
          
          // Força a criação da migração
          this.createShortcutsTable()
          
          return shortcuts
        }
        throw columnError
      }
    } catch (error: any) {
      ErrorLogger.log('DB-GET-004', { error: error.message }, 'DatabaseManager.getAllShortcuts')
      throw createError('DB-GET-004', { originalError: error.message }, 'DatabaseManager.getAllShortcuts')
    }
  }

  getActiveShortcuts(): Shortcut[] {
    try {
      // Primeiro tenta com display_order, se falhar usa fallback
      try {
        const stmt = this.db.prepare('SELECT * FROM shortcuts WHERE is_active = 1 ORDER BY display_order, key_combination')
        return stmt.all()
      } catch (columnError: any) {
        if (columnError.message.includes('display_order')) {
          // Fallback se a coluna display_order não existir ainda
          const stmt = this.db.prepare('SELECT * FROM shortcuts WHERE is_active = 1 ORDER BY key_combination')
          return stmt.all()
        }
        throw columnError
      }
    } catch (error: any) {
      ErrorLogger.log('DB-GET-004', { error: error.message }, 'DatabaseManager.getActiveShortcuts')
      throw createError('DB-GET-004', { originalError: error.message }, 'DatabaseManager.getActiveShortcuts')
    }
  }

  getShortcutById(id: string): Shortcut | null {
    try {
      const stmt = this.db.prepare('SELECT * FROM shortcuts WHERE id = ?')
      return stmt.get(id) || null
    } catch (error: any) {
      ErrorLogger.log('DB-GET-004', { error: error.message }, 'DatabaseManager.getShortcutById')
      throw createError('DB-GET-004', { originalError: error.message }, 'DatabaseManager.getShortcutById')
    }
  }

  getShortcutByKeyCombination(keyCombination: string): Shortcut | null {
    try {
      const stmt = this.db.prepare('SELECT * FROM shortcuts WHERE key_combination = ? AND is_active = 1')
      return stmt.get(keyCombination) || null
    } catch (error: any) {
      ErrorLogger.log('DB-GET-004', { error: error.message }, 'DatabaseManager.getShortcutByKeyCombination')
      throw createError('DB-GET-004', { originalError: error.message }, 'DatabaseManager.getShortcutByKeyCombination')
    }
  }

  createShortcut(shortcut: Omit<Shortcut, 'id' | 'created_at'>): Shortcut {
    try {
      const id = uuidv4()
      const now = new Date().toISOString()
      
      // Get next display order
      const maxOrderResult = this.db.prepare('SELECT MAX(display_order) as max_order FROM shortcuts').get()
      const nextOrder = (maxOrderResult?.max_order || 0) + 1
      
      const stmt = this.db.prepare(`
        INSERT INTO shortcuts (id, name, description, key_combination, song_id, folder, display_order, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      
      stmt.run(
        id,
        shortcut.name,
        shortcut.description || null,
        shortcut.key_combination,
        shortcut.song_id || null,
        shortcut.folder || null,
        shortcut.display_order || nextOrder,
        shortcut.is_active ? 1 : 0,
        now
      )
      
      return { ...shortcut, id, created_at: now, display_order: shortcut.display_order || nextOrder }
    } catch (error: any) {
      ErrorLogger.log('DB-CRT-005', { error: error.message }, 'DatabaseManager.createShortcut')
      throw createError('DB-CRT-005', { originalError: error.message }, 'DatabaseManager.createShortcut')
    }
  }

  updateShortcut(id: string, updates: Partial<Omit<Shortcut, 'id' | 'created_at'>>): boolean {
    try {
      const fields = []
      const values = []
      
      if (updates.name !== undefined) {
        fields.push('name = ?')
        values.push(updates.name)
      }
      if (updates.description !== undefined) {
        fields.push('description = ?')
        values.push(updates.description)
      }
      if (updates.key_combination !== undefined) {
        fields.push('key_combination = ?')
        values.push(updates.key_combination)
      }
      if (updates.song_id !== undefined) {
        fields.push('song_id = ?')
        values.push(updates.song_id)
      }
      if (updates.folder !== undefined) {
        fields.push('folder = ?')
        values.push(updates.folder)
      }
      if (updates.is_active !== undefined) {
        fields.push('is_active = ?')
        values.push(updates.is_active ? 1 : 0)
      }
      if (updates.display_order !== undefined) {
        fields.push('display_order = ?')
        values.push(updates.display_order)
      }
      
      if (fields.length === 0) return false
      
      values.push(id)
      
      const stmt = this.db.prepare(`UPDATE shortcuts SET ${fields.join(', ')} WHERE id = ?`)
      const result = stmt.run(...values)
      
      return result.changes > 0
    } catch (error: any) {
      ErrorLogger.log('DB-UPD-004', { error: error.message }, 'DatabaseManager.updateShortcut')
      throw createError('DB-UPD-004', { originalError: error.message }, 'DatabaseManager.updateShortcut')
    }
  }

  deleteShortcut(id: string): boolean {
    try {
      const stmt = this.db.prepare('DELETE FROM shortcuts WHERE id = ?')
      const result = stmt.run(id)
      return result.changes > 0
    } catch (error: any) {
      ErrorLogger.log('DB-DEL-003', { error: error.message }, 'DatabaseManager.deleteShortcut')
      throw createError('DB-DEL-003', { originalError: error.message }, 'DatabaseManager.deleteShortcut')
    }
  }

  reorderShortcuts(shortcutOrders: { id: string, display_order: number }[]): boolean {
    try {
      const stmt = this.db.prepare('UPDATE shortcuts SET display_order = ? WHERE id = ?')
      
      // Use transaction for atomic updates
      const transaction = this.db.transaction(() => {
        for (const { id, display_order } of shortcutOrders) {
          stmt.run(display_order, id)
        }
      })
      
      transaction()
      return true
    } catch (error: any) {
      ErrorLogger.log('DB-UPD-005', { error: error.message }, 'DatabaseManager.reorderShortcuts')
      throw createError('DB-UPD-005', { originalError: error.message }, 'DatabaseManager.reorderShortcuts')
    }
  }

  // Cloud backup operations
  createCloudBackup(backup: {
    cloudKey: string
    fileName: string
    fileSize: number
    uploadDate: string
    backupHash: string
    status?: 'uploaded' | 'failed' | 'deleted'
  }): any {
    try {
      const stmt = this.db.prepare(`
        INSERT INTO cloud_backups (id, cloud_key, file_name, file_size, upload_date, backup_hash, status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      
      const id = uuidv4()
      const result = stmt.run(
        id,
        backup.cloudKey,
        backup.fileName,
        backup.fileSize,
        backup.uploadDate,
        backup.backupHash,
        backup.status || 'uploaded'
      )
      
      return { id, ...backup }
    } catch (error: any) {
      ErrorLogger.log('DB-CRT-007', { error: error.message }, 'DatabaseManager.createCloudBackup')
      throw createError('DB-CRT-007', { originalError: error.message }, 'DatabaseManager.createCloudBackup')
    }
  }

  getAllCloudBackups(): any[] {
    try {
      const stmt = this.db.prepare('SELECT * FROM cloud_backups ORDER BY upload_date DESC')
      return stmt.all()
    } catch (error: any) {
      ErrorLogger.log('DB-GET-007', { error: error.message }, 'DatabaseManager.getAllCloudBackups')
      throw createError('DB-GET-007', { originalError: error.message }, 'DatabaseManager.getAllCloudBackups')
    }
  }

  getCloudBackupByKey(cloudKey: string): any {
    try {
      const stmt = this.db.prepare('SELECT * FROM cloud_backups WHERE cloud_key = ?')
      return stmt.get(cloudKey)
    } catch (error: any) {
      ErrorLogger.log('DB-GET-008', { error: error.message }, 'DatabaseManager.getCloudBackupByKey')
      throw createError('DB-GET-008', { originalError: error.message }, 'DatabaseManager.getCloudBackupByKey')
    }
  }

  updateCloudBackupStatus(cloudKey: string, status: 'uploaded' | 'failed' | 'deleted', errorMessage?: string): boolean {
    try {
      const stmt = this.db.prepare(`
        UPDATE cloud_backups 
        SET status = ?, error_message = ?, updated_at = CURRENT_TIMESTAMP 
        WHERE cloud_key = ?
      `)
      const result = stmt.run(status, errorMessage || null, cloudKey)
      return result.changes > 0
    } catch (error: any) {
      ErrorLogger.log('DB-UPD-006', { error: error.message }, 'DatabaseManager.updateCloudBackupStatus')
      throw createError('DB-UPD-006', { originalError: error.message }, 'DatabaseManager.updateCloudBackupStatus')
    }
  }

  deleteCloudBackup(cloudKey: string): boolean {
    try {
      const stmt = this.db.prepare('DELETE FROM cloud_backups WHERE cloud_key = ?')
      const result = stmt.run(cloudKey)
      return result.changes > 0
    } catch (error: any) {
      ErrorLogger.log('DB-DEL-004', { error: error.message }, 'DatabaseManager.deleteCloudBackup')
      throw createError('DB-DEL-004', { originalError: error.message }, 'DatabaseManager.deleteCloudBackup')
    }
  }

  // Cleanup old cloud backup records (but not the actual files)
  cleanupOldCloudBackupRecords(daysOld: number = 30): number {
    try {
      const stmt = this.db.prepare(`
        DELETE FROM cloud_backups 
        WHERE upload_date < datetime('now', '-${daysOld} days')
      `)
      const result = stmt.run()
      return result.changes
    } catch (error: any) {
      ErrorLogger.log('DB-DEL-005', { error: error.message }, 'DatabaseManager.cleanupOldCloudBackupRecords')
      throw createError('DB-DEL-005', { originalError: error.message }, 'DatabaseManager.cleanupOldCloudBackupRecords')
    }
  }

  // Security log operations
  logSecurityEvent(event: {
    id: string
    eventType: 'license_tampering' | 'license_validation_failure' | 'time_manipulation' | 'trial_abuse'
    deviceId: string
    details?: string
    previousStatus?: string
    currentStatus?: string
    severity?: 'low' | 'medium' | 'high' | 'critical'
  }): void {
    try {
      const stmt = this.db.prepare(`
        INSERT INTO security_log 
        (id, event_type, device_id, details, previous_status, current_status, severity, timestamp) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      stmt.run(
        event.id,
        event.eventType,
        event.deviceId,
        event.details || null,
        event.previousStatus || null,
        event.currentStatus || null,
        event.severity || 'medium',
        new Date().toISOString()
      )
    } catch (error: any) {
      ErrorLogger.log('DB-SEC-001', { error: error.message }, 'DatabaseManager.logSecurityEvent')
      console.error('Failed to log security event:', error)
    }
  }

  getSecurityLogs(limit: number = 100): any[] {
    try {
      const stmt = this.db.prepare(`
        SELECT * FROM security_log 
        ORDER BY timestamp DESC 
        LIMIT ?
      `)
      return stmt.all(limit)
    } catch (error: any) {
      ErrorLogger.log('DB-SEC-002', { error: error.message }, 'DatabaseManager.getSecurityLogs')
      return []
    }
  }

  getSecurityLogsByType(eventType: string, limit: number = 50): any[] {
    try {
      const stmt = this.db.prepare(`
        SELECT * FROM security_log 
        WHERE event_type = ?
        ORDER BY timestamp DESC 
        LIMIT ?
      `)
      return stmt.all(eventType, limit)
    } catch (error: any) {
      ErrorLogger.log('DB-SEC-003', { error: error.message }, 'DatabaseManager.getSecurityLogsByType')
      return []
    }
  }

  // Execution log operations
  addExecutionLog(log: {
    schedule_id?: string
    song_played: string
    type: 'scheduled' | 'manual' | 'hymn' | 'license_activation' | 'login'
    details?: string
  }): ExecutionLog {
    try {
      const id = uuidv4()
      const stmt = this.db.prepare(`
        INSERT INTO execution_log (id, schedule_id, executed_at, song_played, type, details)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      stmt.run(
        id,
        log.schedule_id || null,
        new Date().toISOString(),
        log.song_played,
        log.type,
        log.details || null
      )
      
      const executionLog: ExecutionLog = {
        id,
        schedule_id: log.schedule_id,
        executed_at: new Date().toISOString(),
        song_played: log.song_played,
        type: log.type
      }
      
      return executionLog
    } catch (error: any) {
      ErrorLogger.log('DB-CRT-008', { error: error.message }, 'DatabaseManager.addExecutionLog')
      throw createError('DB-CRT-008', { originalError: error.message }, 'DatabaseManager.addExecutionLog')
    }
  }

  getExecutionLogs(limit: number = 100): ExecutionLog[] {
    try {
      const stmt = this.db.prepare(`
        SELECT * FROM execution_log 
        ORDER BY executed_at DESC 
        LIMIT ?
      `)
      return stmt.all(limit) as ExecutionLog[]
    } catch (error: any) {
      ErrorLogger.log('DB-GET-009', { error: error.message }, 'DatabaseManager.getExecutionLogs')
      return []
    }
  }

  close(): void {
    if (this.db) {
      this.db.close()
    }
    this.isInitialized = false
  }

  // Testa se a conexão do banco está funcionando
  testConnection(): boolean {
    try {
      // Tenta executar uma query simples
      this.db.prepare('SELECT 1').get()
      return true
    } catch (error) {
      console.warn('Database connection test failed:', error)
      return false
    }
  }

  backup(): Buffer {
    return this.db.serialize()
  }

  restore(data: Buffer): void {
    // Esta funcionalidade será implementada posteriormente
    // com uma estratégia de backup/restore mais robusta
    throw new Error('Restore functionality will be implemented in backup system')
  }
}

// Export singleton instance
export const database = new DatabaseManager()