const Database = require('better-sqlite3')
import { app } from 'electron'
import { join } from 'path'
import { readFileSync } from 'fs'
import { v4 as uuidv4 } from 'uuid'
import type { Song, Schedule, Hymn, Setting, ExecutionLog } from '../../shared/types'
import { ErrorLogger, createError, ERROR_CODES } from '../../shared/errorCodes'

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
    if (this.isInitialized) return

    try {
      // Carrega e executa o schema SQL
      const schemaPath = join(__dirname, 'schema.sql')
      const schema = readFileSync(schemaPath, 'utf-8')
      
      this.db.exec(schema)
      
      // Executa migrações
      await this.runMigrations()
      
      this.isInitialized = true
      
      ErrorLogger.success('Database initialized successfully', null, 'DatabaseManager.initialize')
    } catch (error: any) {
      ErrorLogger.log(ERROR_CODES.DATABASE.CONNECTION.INIT_FAILED, { error: error.message }, 'DatabaseManager.initialize')
      throw createError(ERROR_CODES.DATABASE.CONNECTION.INIT_FAILED, { originalError: error.message }, 'DatabaseManager.initialize')
    }
  }

  private async runMigrations(): Promise<void> {
    try {
      // Migração 1: Adicionar coluna duration_seconds à tabela schedules
      const hasColumn = this.checkColumnExists('schedules', 'duration_seconds')
      if (!hasColumn) {
        this.db.exec('ALTER TABLE schedules ADD COLUMN duration_seconds INTEGER DEFAULT 10')
        ErrorLogger.success('Migration: Added duration_seconds column to schedules table', null, 'DatabaseManager.runMigrations')
      }

      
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

  // Songs operations
  createSong(song: Omit<Song, 'id' | 'created_at'>): Song {
    const id = uuidv4()
    const now = new Date().toISOString()
    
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
      
      // Reset auto-increment counters
      this.db.exec(`
        DELETE FROM sqlite_sequence WHERE name IN ('songs', 'schedules', 'hymns', 'execution_log');
      `)
      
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

  close(): void {
    this.db.close()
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