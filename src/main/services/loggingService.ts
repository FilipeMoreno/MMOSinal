import { join } from 'path'
import { app } from 'electron'
import * as fs from 'fs'
import { ErrorLogger, LogEntry } from '../../shared/errorCodes'

export interface LoggerConfig {
  maxLogFiles: number
  maxLogSizeBytes: number
  logLevel: 'debug' | 'info' | 'warning' | 'error'
  enableConsole: boolean
  enableFile: boolean
  enableDatabase: boolean
}

class LoggingService {
  private config: LoggerConfig
  private logFilePath: string
  private currentLogFile: string
  private isInitialized = false
  private cleanupInterval: NodeJS.Timeout | null = null
  
  constructor() {
    this.config = {
      maxLogFiles: 10,
      maxLogSizeBytes: 10 * 1024 * 1024, // 10MB
      logLevel: 'info',
      enableConsole: true,
      enableFile: true,
      enableDatabase: true
    }
    
    const userDataPath = app.getPath('userData')
    this.logFilePath = join(userDataPath, 'logs')
    this.currentLogFile = join(this.logFilePath, `mmosinal-${this.getCurrentDateString()}.log`)
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return

    try {
      // Cria diretório de logs se não existir
      if (!fs.existsSync(this.logFilePath)) {
        fs.mkdirSync(this.logFilePath, { recursive: true })
      }

      // Remove logs antigos
      await this.cleanupOldLogs()

      // Cria arquivo de log atual se não existir
      if (!fs.existsSync(this.currentLogFile)) {
        fs.writeFileSync(this.currentLogFile, '')
      }

      this.isInitialized = true
      this.startAutoCleanup()
      this.info('LoggingService initialized successfully')
    } catch (error) {
      console.error('Failed to initialize LoggingService:', error)
    }
  }

  private startAutoCleanup(): void {
    // Executa limpeza a cada 24 horas
    const cleanupIntervalMs = 24 * 60 * 60 * 1000 // 24 horas
    
    this.cleanupInterval = setInterval(async () => {
      try {
        await this.cleanupOldLogs()
        this.info('Automatic log cleanup completed')
      } catch (error: any) {
        this.error('Failed to perform automatic cleanup', 'LOGGING_SERVICE', { error: error.message })
      }
    }, cleanupIntervalMs)
  }

  public stopAutoCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval)
      this.cleanupInterval = null
    }
  }

  private getCurrentDateString(): string {
    const now = new Date()
    return now.toISOString().split('T')[0] // YYYY-MM-DD
  }

  private getCurrentTimestamp(): string {
    return new Date().toISOString()
  }

  private shouldLog(level: string): boolean {
    const levels = { debug: 0, info: 1, warning: 2, error: 3 }
    const currentLevel = levels[this.config.logLevel as keyof typeof levels]
    const messageLevel = levels[level as keyof typeof levels]
    return messageLevel >= currentLevel
  }

  private async writeToFile(logEntry: string): Promise<void> {
    if (!this.config.enableFile || !this.isInitialized) return

    try {
      // Verifica se o arquivo atual não está muito grande
      if (fs.existsSync(this.currentLogFile)) {
        const stats = fs.statSync(this.currentLogFile)
        if (stats.size > this.config.maxLogSizeBytes) {
          await this.rotateLogFile()
        }
      }

      // Adiciona a entrada ao arquivo
      fs.appendFileSync(this.currentLogFile, logEntry + '\n')
    } catch (error) {
      console.error('Failed to write to log file:', error)
    }
  }

  private async rotateLogFile(): Promise<void> {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const rotatedFile = join(this.logFilePath, `mmosinal-${timestamp}.log`)
      
      if (fs.existsSync(this.currentLogFile)) {
        fs.renameSync(this.currentLogFile, rotatedFile)
      }
      
      // Cria novo arquivo
      fs.writeFileSync(this.currentLogFile, '')
      
      // Remove logs antigos
      await this.cleanupOldLogs()
    } catch (error) {
      console.error('Failed to rotate log file:', error)
    }
  }

  private async cleanupOldLogs(): Promise<void> {
    try {
      const files = fs.readdirSync(this.logFilePath)
      const logFiles = files
        .filter(file => file.startsWith('mmosinal-') && file.endsWith('.log'))
        .map(file => ({
          name: file,
          path: join(this.logFilePath, file),
          stats: fs.statSync(join(this.logFilePath, file))
        }))
        .sort((a, b) => b.stats.mtime.getTime() - a.stats.mtime.getTime())

      // Remove arquivos excedentes
      if (logFiles.length > this.config.maxLogFiles) {
        const filesToRemove = logFiles.slice(this.config.maxLogFiles)
        filesToRemove.forEach(file => {
          try {
            fs.unlinkSync(file.path)
          } catch (error) {
            console.error(`Failed to remove old log file ${file.name}:`, error)
          }
        })
      }
    } catch (error) {
      console.error('Failed to cleanup old logs:', error)
    }
  }

  private formatLogEntry(level: string, message: string, context?: string, details?: any): string {
    const timestamp = this.getCurrentTimestamp()
    const contextStr = context ? ` [${context}]` : ''
    const detailsStr = details ? ` | Details: ${JSON.stringify(details)}` : ''
    
    return `[${timestamp}] [${level.toUpperCase()}]${contextStr} ${message}${detailsStr}`
  }

  private async logInternal(level: 'debug' | 'info' | 'warning' | 'error', message: string, context?: string, details?: any, errorCode?: string): Promise<void> {
    if (!this.shouldLog(level)) return

    const logEntry = this.formatLogEntry(level, message, context, details)

    // Console output
    if (this.config.enableConsole) {
      const emoji = { debug: '🔍', info: 'ℹ️', warning: '⚠️', error: '❌' }[level]
      console.log(`${emoji} ${logEntry}`)
    }

    // File output
    await this.writeToFile(logEntry)

    // Registra também no ErrorLogger existente para manter compatibilidade
    if (this.config.enableDatabase) {
      const entry: LogEntry = {
        timestamp: this.getCurrentTimestamp(),
        code: errorCode || level.toUpperCase(),
        message,
        details,
        context,
        level: level === 'debug' ? 'info' : level
      }
      
      ErrorLogger['logs'].push(entry)
    }
  }

  // Métodos públicos para logging
  async debug(message: string, context?: string, details?: any): Promise<void> {
    await this.logInternal('debug', message, context, details)
  }

  async info(message: string, context?: string, details?: any): Promise<void> {
    await this.logInternal('info', message, context, details)
  }

  async warning(message: string, context?: string, details?: any): Promise<void> {
    await this.logInternal('warning', message, context, details)
  }

  async error(message: string, context?: string, details?: any, errorCode?: string): Promise<void> {
    await this.logInternal('error', message, context, details, errorCode)
  }

  // Métodos específicos para módulos do sistema
  async logDatabaseOperation(operation: string, table: string, success: boolean, details?: any): Promise<void> {
    const message = `Database ${operation} on ${table}: ${success ? 'SUCCESS' : 'FAILED'}`
    const context = 'DATABASE'
    
    if (success) {
      await this.info(message, context, details)
    } else {
      await this.error(message, context, details)
    }
  }

  async logAudioOperation(operation: string, file?: string, success: boolean = true, details?: any): Promise<void> {
    const message = `Audio ${operation}${file ? ` (${file})` : ''}: ${success ? 'SUCCESS' : 'FAILED'}`
    const context = 'AUDIO'
    
    if (success) {
      await this.info(message, context, details)
    } else {
      await this.error(message, context, details)
    }
  }

  async logSchedulerOperation(operation: string, scheduleId?: string, success: boolean = true, details?: any): Promise<void> {
    const message = `Scheduler ${operation}${scheduleId ? ` (${scheduleId})` : ''}: ${success ? 'SUCCESS' : 'FAILED'}`
    const context = 'SCHEDULER'
    
    if (success) {
      await this.info(message, context, details)
    } else {
      await this.error(message, context, details)
    }
  }

  async logFileOperation(operation: string, filePath?: string, success: boolean = true, details?: any): Promise<void> {
    const message = `File ${operation}${filePath ? ` (${filePath})` : ''}: ${success ? 'SUCCESS' : 'FAILED'}`
    const context = 'FILE_SYSTEM'
    
    if (success) {
      await this.info(message, context, details)
    } else {
      await this.error(message, context, details)
    }
  }

  async logUserAction(action: string, userId?: string, details?: any): Promise<void> {
    const message = `User action: ${action}${userId ? ` (${userId})` : ''}`
    const context = 'USER_ACTION'
    
    await this.info(message, context, details)
  }

  async logSystemEvent(event: string, details?: any): Promise<void> {
    const message = `System event: ${event}`
    const context = 'SYSTEM'
    
    await this.info(message, context, details)
  }

  // Métodos para configuração
  updateConfig(newConfig: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...newConfig }
  }

  getConfig(): LoggerConfig {
    return { ...this.config }
  }

  // Métodos para leitura de logs
  async getLogFiles(): Promise<string[]> {
    try {
      if (!fs.existsSync(this.logFilePath)) return []
      
      const files = fs.readdirSync(this.logFilePath)
      return files
        .filter(file => file.startsWith('mmosinal-') && file.endsWith('.log'))
        .sort((a, b) => b.localeCompare(a)) // Mais recentes primeiro
    } catch (error) {
      console.error('Failed to get log files:', error)
      return []
    }
  }

  async readLogFile(filename?: string): Promise<string> {
    try {
      const targetFile = filename ? join(this.logFilePath, filename) : this.currentLogFile
      
      if (!fs.existsSync(targetFile)) {
        return ''
      }
      
      return fs.readFileSync(targetFile, 'utf8')
    } catch (error) {
      console.error('Failed to read log file:', error)
      return ''
    }
  }

  async getRecentLogs(lines: number = 100): Promise<string> {
    try {
      const content = await this.readLogFile()
      const logLines = content.split('\n').filter(line => line.trim())
      
      return logLines.slice(-lines).join('\n')
    } catch (error) {
      console.error('Failed to get recent logs:', error)
      return ''
    }
  }

  // Método para limpar todos os logs
  async clearAllLogs(): Promise<void> {
    try {
      const files = await this.getLogFiles()
      files.forEach(file => {
        try {
          fs.unlinkSync(join(this.logFilePath, file))
        } catch (error) {
          console.error(`Failed to remove log file ${file}:`, error)
        }
      })
      
      // Cria novo arquivo atual
      fs.writeFileSync(this.currentLogFile, '')
      
      await this.info('All logs cleared successfully')
    } catch (error) {
      console.error('Failed to clear logs:', error)
    }
  }

  // Método para exportar logs
  async exportLogs(outputPath: string): Promise<void> {
    try {
      // Cria o diretório se não existir
      const outputDir = require('path').dirname(outputPath)
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true })
      }

      const files = await this.getLogFiles()
      const allLogs: string[] = []
      
      for (const file of files) {
        const content = await this.readLogFile(file)
        if (content) {
          allLogs.push(`\n=== ${file} ===\n${content}`)
        }
      }
      
      const exportContent = allLogs.join('\n')
      fs.writeFileSync(outputPath, exportContent)
      
      await this.info(`Logs exported to: ${outputPath}`)
    } catch (error: any) {
      await this.error('Failed to export logs', 'EXPORT', { error: error.message, outputPath })
    }
  }
}

// Singleton instance
export const loggingService = new LoggingService()