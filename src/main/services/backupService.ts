import { app, dialog } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync } from 'fs'
import { database } from '../database/database'

// Use require for JSZip to avoid TypeScript import issues
const JSZip = require('jszip')

export interface BackupMetadata {
  version: string
  created_at: string
  app_version: string
  hash: string
  file_count: number
  database_size: number
}

export class BackupService {
  private autoBackupTimer: NodeJS.Timeout | null = null

  private getMusicPath(): string {
    const userDataPath = app.getPath('userData')
    return join(userDataPath, 'music')
  }

  private getDatabasePath(): string {
    const userDataPath = app.getPath('userData')
    return join(userDataPath, 'mmosinal.db')
  }

  private getBackupPath(): string {
    const userDataPath = app.getPath('userData')
    const backupPath = join(userDataPath, 'backups')
    if (!existsSync(backupPath)) {
      mkdirSync(backupPath, { recursive: true })
    }
    return backupPath
  }

  private calculateSimpleHash(content: string): string {
    let hash = 0
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(16)
  }

  private async addFolderToZip(zip: any, folderPath: string, relativePath: string): Promise<number> {
    let fileCount = 0

    if (!existsSync(folderPath)) {
      return fileCount
    }

    try {
      const items = readdirSync(folderPath)
      
      for (const item of items) {
        const itemPath = join(folderPath, item)
        const stat = statSync(itemPath)
        
        if (stat.isFile()) {
          // Adiciona arquivo ao ZIP
          const fileContent = readFileSync(itemPath)
          zip.file(join(relativePath, item), fileContent)
          fileCount++
        } else if (stat.isDirectory()) {
          // Recursivamente adiciona subpastas
          const subFolderCount = await this.addFolderToZip(
            zip, 
            itemPath, 
            join(relativePath, item)
          )
          fileCount += subFolderCount
        }
      }
    } catch (error) {
      console.error(`Error processing folder ${folderPath}:`, error)
    }

    return fileCount
  }

  async createBackup(): Promise<{ success: boolean; filePath?: string; error?: string }> {
    try {
      const zip = new JSZip()
      let totalFileCount = 0

      // 1. Backup do banco de dados
      const dbPath = this.getDatabasePath()
      if (existsSync(dbPath)) {
        const dbContent = readFileSync(dbPath)
        zip.file('database/mmosinal.db', dbContent)
        console.log('Database added to backup')
      }

      // 2. Backup das pastas de música
      const musicPath = this.getMusicPath()
      const musicFolders = ['sinal', 'oracao', 'hinos', 'entrada', 'especiais']
      
      for (const folder of musicFolders) {
        const folderPath = join(musicPath, folder)
        const fileCount = await this.addFolderToZip(zip, folderPath, `music/${folder}`)
        totalFileCount += fileCount
        console.log(`Added ${fileCount} files from ${folder} folder`)
      }

      // 3. Backup das configurações
      const allSettings = database.getAllSettings()
      const settingsContent = JSON.stringify(allSettings, null, 2)
      zip.file('settings/app-settings.json', settingsContent)

      // 4. Backup dos logs recentes
      const recentLogs = database.getRecentExecutions(100)
      const logsContent = JSON.stringify(recentLogs, null, 2)
      zip.file('logs/execution.log', logsContent)

      // 5. Criar metadata
      const metadata: BackupMetadata = {
        version: '1.0',
        created_at: new Date().toISOString(),
        app_version: app.getVersion(),
        hash: this.calculateSimpleHash(settingsContent + logsContent),
        file_count: totalFileCount,
        database_size: existsSync(dbPath) ? statSync(dbPath).size : 0
      }

      zip.file('metadata.json', JSON.stringify(metadata, null, 2))

      // 6. Gerar arquivo ZIP
      const zipContent = await zip.generateAsync({ 
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 }
      })

      // 7. Salvar arquivo
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19)
      const defaultFileName = `mmosinal-backup-${timestamp}.mmosinal`
      
      const result = await dialog.showSaveDialog({
        title: 'Salvar Backup',
        defaultPath: defaultFileName,
        filters: [
          { name: 'Backup MMOSinal', extensions: ['mmosinal'] },
          { name: 'Todos os arquivos', extensions: ['*'] }
        ]
      })

      if (result.canceled || !result.filePath) {
        return { success: false, error: 'Backup cancelado pelo usuário' }
      }

      writeFileSync(result.filePath, zipContent)

      console.log(`Backup created successfully: ${result.filePath}`)
      console.log(`Files included: ${totalFileCount}`)
      console.log(`Database size: ${metadata.database_size} bytes`)

      return { success: true, filePath: result.filePath }
    } catch (error) {
      console.error('Error creating backup:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }

  async createAutoBackup(): Promise<{ success: boolean; filePath?: string; error?: string }> {
    try {
      const zip = new JSZip()
      let totalFileCount = 0

      // 1. Backup do banco de dados
      const dbPath = this.getDatabasePath()
      if (existsSync(dbPath)) {
        const dbContent = readFileSync(dbPath)
        zip.file('database/mmosinal.db', dbContent)
      }

      // 2. Backup das pastas de música
      const musicPath = this.getMusicPath()
      const musicFolders = ['sinal', 'oracao', 'hinos', 'entrada', 'especiais']
      
      for (const folder of musicFolders) {
        const folderPath = join(musicPath, folder)
        const fileCount = await this.addFolderToZip(zip, folderPath, `music/${folder}`)
        totalFileCount += fileCount
      }

      // 3. Backup das configurações
      const allSettings = database.getAllSettings()
      const settingsContent = JSON.stringify(allSettings, null, 2)
      zip.file('settings/app-settings.json', settingsContent)

      // 4. Backup dos logs recentes
      const recentLogs = database.getRecentExecutions(100)
      const logsContent = JSON.stringify(recentLogs, null, 2)
      zip.file('logs/execution.log', logsContent)

      // 5. Criar metadata
      const metadata: BackupMetadata = {
        version: '1.0',
        created_at: new Date().toISOString(),
        app_version: app.getVersion(),
        hash: this.calculateSimpleHash(settingsContent + logsContent),
        file_count: totalFileCount,
        database_size: existsSync(dbPath) ? statSync(dbPath).size : 0
      }

      zip.file('metadata.json', JSON.stringify(metadata, null, 2))

      // 6. Gerar arquivo ZIP
      const zipContent = await zip.generateAsync({ 
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 }
      })

      // 7. Salvar arquivo automaticamente na pasta de backups
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19)
      const fileName = `auto-backup-${timestamp}.mmosinal`
      const filePath = join(this.getBackupPath(), fileName)
      
      writeFileSync(filePath, zipContent)

      console.log(`Auto backup created: ${filePath}`)
      console.log(`Files included: ${totalFileCount}`)

      return { success: true, filePath }
    } catch (error) {
      console.error('Error creating auto backup:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }

  async selectBackupFile(): Promise<{ success: boolean; filePath?: string; metadata?: BackupMetadata; error?: string }> {
    try {
      // 1. Selecionar arquivo de backup
      const result = await dialog.showOpenDialog({
        title: 'Selecionar Backup',
        filters: [
          { name: 'Backup MMOSinal', extensions: ['mmosinal'] },
          { name: 'Todos os arquivos', extensions: ['*'] }
        ],
        properties: ['openFile']
      })

      if (result.canceled || result.filePaths.length === 0) {
        return { success: false, error: 'Seleção cancelada pelo usuário' }
      }

      const backupPath = result.filePaths[0]
      
      // 2. Validar backup e obter metadata
      const validation = await this.validateBackup(backupPath)
      if (!validation.valid) {
        return { success: false, error: validation.error }
      }

      return { 
        success: true, 
        filePath: backupPath,
        metadata: validation.metadata
      }
    } catch (error) {
      console.error('Error selecting backup file:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }

  async restoreBackup(): Promise<{ success: boolean; error?: string }> {
    try {
      const selection = await this.selectBackupFile()
      if (!selection.success || !selection.filePath) {
        return { success: false, error: selection.error }
      }

      return await this.restoreFromFile(selection.filePath)
    } catch (error) {
      console.error('Error restoring backup:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }

  async restoreFromFile(backupPath: string): Promise<{ success: boolean; error?: string }> {
    try {
      // 1. Ler e validar arquivo ZIP
      const zipContent = readFileSync(backupPath)
      const zip = await JSZip.loadAsync(zipContent)

      // 2. Validar metadata
      const metadataFile = zip.file('metadata.json')
      if (!metadataFile) {
        return { success: false, error: 'Arquivo de backup inválido: metadata não encontrado' }
      }

      const metadataContent = await metadataFile.async('string')
      const metadata: BackupMetadata = JSON.parse(metadataContent)
      
      console.log('Backup metadata:', metadata)

      // 3. Restaurar banco de dados
      const dbFile = zip.file('database/mmosinal.db')
      if (dbFile) {
        const dbContent = await dbFile.async('nodebuffer')
        const dbPath = this.getDatabasePath()
        writeFileSync(dbPath, dbContent)
        console.log('Database restored')
      }

      // 4. Restaurar configurações
      const settingsFile = zip.file('settings/app-settings.json')
      if (settingsFile) {
        const settingsContent = await settingsFile.async('string')
        const settingsPath = join(app.getPath('userData'), 'settings', 'app-settings.json')
        const settingsDirPath = join(app.getPath('userData'), 'settings')
        if (!existsSync(settingsDirPath)) {
          mkdirSync(settingsDirPath, { recursive: true })
        }
        writeFileSync(settingsPath, settingsContent)
        console.log('Settings restored')
      }

      // 5. Restaurar logs
      const logsFile = zip.file('logs/execution.log')
      if (logsFile) {
        const logsContent = await logsFile.async('string')
        const logsPath = join(app.getPath('userData'), 'logs', 'execution.log')
        const logsDirPath = join(app.getPath('userData'), 'logs')
        if (!existsSync(logsDirPath)) {
          mkdirSync(logsDirPath, { recursive: true })
        }
        writeFileSync(logsPath, logsContent)
        console.log('Logs restored')
      }

      // 6. Restaurar arquivos de música
      const musicPath = this.getMusicPath()
      if (!existsSync(musicPath)) {
        mkdirSync(musicPath, { recursive: true })
      }
      let restoredFileCount = 0

      // Process files sequentially to avoid async issues
      const musicFiles: Array<{ path: string; file: any }> = []
      zip.forEach((relativePath: string, file: any) => {
        if (relativePath.startsWith('music/') && !file.dir) {
          musicFiles.push({ path: relativePath, file })
        }
      })

      for (const { path: relativePath, file } of musicFiles) {
        const content = await file.async('nodebuffer')
        const fullPath = join(app.getPath('userData'), relativePath)
        
        // Criar diretório se não existir
        const dirPath = join(fullPath, '..')
        if (!existsSync(dirPath)) {
          mkdirSync(dirPath, { recursive: true })
        }
        
        writeFileSync(fullPath, content)
        restoredFileCount++
      }

      console.log(`Backup restored successfully`)
      console.log(`Files restored: ${restoredFileCount}`)

      return { success: true }
    } catch (error) {
      console.error('Error restoring backup:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }

  async validateBackup(filePath: string): Promise<{ valid: boolean; metadata?: BackupMetadata; error?: string }> {
    try {
      const zipContent = readFileSync(filePath)
      const zip = await JSZip.loadAsync(zipContent)

      const metadataFile = zip.file('metadata.json')
      if (!metadataFile) {
        return { valid: false, error: 'Metadata não encontrado' }
      }

      const metadataContent = await metadataFile.async('string')
      const metadata: BackupMetadata = JSON.parse(metadataContent)

      // Verificações básicas
      const hasDatabase = zip.file('database/mmosinal.db') !== null
      const hasSettings = zip.file('settings/app-settings.json') !== null

      if (!hasDatabase || !hasSettings) {
        return { valid: false, error: 'Backup incompleto: arquivos essenciais ausentes' }
      }

      return { valid: true, metadata }
    } catch (error) {
      return { 
        valid: false, 
        error: error instanceof Error ? error.message : 'Erro ao validar backup' 
      }
    }
  }

  async cleanupOldBackups(): Promise<void> {
    try {
      const backupPath = this.getBackupPath()
      const files = readdirSync(backupPath)
      const backupFiles = files
        .filter(file => file.endsWith('.mmosinal') && file.startsWith('auto-backup-'))
        .map(file => ({
          name: file,
          path: join(backupPath, file),
          stats: statSync(join(backupPath, file))
        }))
        .sort((a, b) => b.stats.mtime.getTime() - a.stats.mtime.getTime()) // Mais recente primeiro

      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      
      for (const file of backupFiles) {
        if (file.stats.mtime < sevenDaysAgo) {
          try {
            require('fs').unlinkSync(file.path)
            console.log(`Removed old backup: ${file.name}`)
          } catch (error) {
            console.error(`Error removing backup ${file.name}:`, error)
          }
        }
      }
    } catch (error) {
      console.error('Error cleaning up old backups:', error)
    }
  }

  async getBackupList(): Promise<Array<{
    name: string
    path: string
    size: number
    created: Date
    isAuto: boolean
  }>> {
    try {
      const backupPath = this.getBackupPath()
      const files = readdirSync(backupPath)
      
      return files
        .filter(file => file.endsWith('.mmosinal'))
        .map(file => {
          const filePath = join(backupPath, file)
          const stats = statSync(filePath)
          return {
            name: file,
            path: filePath,
            size: stats.size,
            created: stats.mtime,
            isAuto: file.startsWith('auto-backup-')
          }
        })
        .sort((a, b) => b.created.getTime() - a.created.getTime())
    } catch (error) {
      console.error('Error getting backup list:', error)
      return []
    }
  }

  startAutoBackup(): void {
    this.stopAutoBackup() // Para qualquer timer existente
    
    try {
      const autoBackupEnabled = database.getSetting('auto_backup_enabled')
      const backupInterval = parseInt(database.getSetting('auto_backup_interval') || '24') // horas
      
      if (autoBackupEnabled !== '1') return
      
      const intervalMs = backupInterval * 60 * 60 * 1000 // Converter para milissegundos
      
      this.autoBackupTimer = setInterval(async () => {
        console.log('Running automatic backup...')
        await this.createAutoBackup()
        await this.cleanupOldBackups()
      }, intervalMs)
      
      console.log(`Auto backup started with ${backupInterval}h interval`)
    } catch (error) {
      console.error('Error starting auto backup:', error)
    }
  }

  stopAutoBackup(): void {
    if (this.autoBackupTimer) {
      clearInterval(this.autoBackupTimer)
      this.autoBackupTimer = null
      console.log('Auto backup stopped')
    }
  }

  async createExitBackup(): Promise<void> {
    try {
      const autoBackupEnabled = database.getSetting('auto_backup_enabled')
      if (autoBackupEnabled === '1') {
        console.log('Creating exit backup...')
        await this.createAutoBackup()
        await this.cleanupOldBackups()
      }
    } catch (error) {
      console.error('Error creating exit backup:', error)
    }
  }

  async deleteBackup(filePath: string): Promise<{ success: boolean; error?: string }> {
    try {
      const backupPath = this.getBackupPath()
      const fullPath = join(backupPath, filePath)

      if (existsSync(fullPath)) {
        require('fs').unlinkSync(fullPath)
        console.log(`Deleted backup: ${filePath}`)
        return { success: true }
      } else {
        return { success: false, error: 'Backup not found' }
      }
    } catch (error) {
      console.error(`Error deleting backup ${filePath}:`, error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  async exportBackup(fileName: string): Promise<{ success: boolean; error?: string }> {
    try {
      const backupPath = this.getBackupPath()
      const filePath = join(backupPath, fileName)

      if (!existsSync(filePath)) {
        return { success: false, error: 'Backup file not found' }
      }

      const result = await dialog.showSaveDialog({
        title: 'Exportar Backup',
        defaultPath: fileName,
        filters: [
          { name: 'Backup MMOSinal', extensions: ['mmosinal'] },
          { name: 'Todos os arquivos', extensions: ['*'] }
        ]
      })

      if (result.canceled || !result.filePath) {
        return { success: false, error: 'Exportação cancelada pelo usuário' }
      }

      const backupContent = readFileSync(filePath)
      writeFileSync(result.filePath, backupContent)

      console.log(`Backup exported successfully to: ${result.filePath}`)
      return { success: true }
    } catch (error) {
      console.error(`Error exporting backup ${fileName}:`, error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

// Export singleton instance
export const backupService = new BackupService()
