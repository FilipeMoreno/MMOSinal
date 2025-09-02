import { app, dialog, BrowserWindow } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync } from 'fs'
import { database } from '../database/database'
import { loggingService } from './loggingService'
import { cloudBackupService } from './cloudBackupService'

// Use require for JSZip to avoid TypeScript import issues
const JSZip = require('jszip')

export interface RestoreProgressInfo {
  stage: 'validation' | 'database' | 'cleanup' | 'extraction' | 'verification' | 'complete'
  message: string
  progress: number // 0-100
  filesProcessed?: number
  totalFiles?: number
}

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
  private mainWindow: BrowserWindow | null = null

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

  private async getAllMusicFolders(): Promise<string[]> {
    try {
      const musicPath = this.getMusicPath()
      const folders: string[] = []
      
      // Adiciona pastas padrão sempre (mesmo se não existirem fisicamente)
      const defaultFolders = ['sinal', 'oracao', 'hinos', 'entrada', 'especiais']
      folders.push(...defaultFolders)
      
      // Adiciona pastas customizadas que existem fisicamente
      if (existsSync(musicPath)) {
        const items = readdirSync(musicPath)
        for (const item of items) {
          const itemPath = join(musicPath, item)
          const stat = statSync(itemPath)
          if (stat.isDirectory() && !defaultFolders.includes(item)) {
            folders.push(item)
          }
        }
      }
      
      return Array.from(new Set(folders)) // Remove duplicatas
    } catch (error) {
      console.error('Error getting music folders:', error)
      return ['sinal', 'oracao', 'hinos', 'entrada', 'especiais'] // Fallback para pastas padrão
    }
  }

  private async verifyRestoreIntegrity(): Promise<{ valid: boolean; issues: string[] }> {
    const issues: string[] = []
    
    try {
      // Verificar se o banco de dados está acessível
      const dbPath = this.getDatabasePath()
      if (!existsSync(dbPath)) {
        issues.push('Database file not found after restore')
      }
      
      // Verificar se as pastas de música básicas existem
      const musicPath = this.getMusicPath()
      const requiredFolders = ['sinal', 'oracao', 'hinos', 'entrada', 'especiais']
      
      for (const folder of requiredFolders) {
        const folderPath = join(musicPath, folder)
        if (!existsSync(folderPath)) {
          issues.push(`Required music folder missing: ${folder}`)
        }
      }
      
      // Verificar se conseguimos acessar as configurações do banco
      try {
        const testSetting = database.getSetting('volume')
        if (!testSetting) {
          // Não é necessariamente um erro, apenas uma observação
          console.log('Note: Volume setting not found (may be intentional)')
        }
      } catch (error) {
        issues.push('Database access test failed')
      }
      
    } catch (error) {
      issues.push(`Verification error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
    
    return {
      valid: issues.length === 0,
      issues
    }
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

  async createBackup(): Promise<{ success: boolean; filePath?: string; error?: string; r2Available?: boolean }> {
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

      // 2. Backup de todas as pastas de música (padrão + customizadas)
      const musicPath = this.getMusicPath()
      const allFolders = await this.getAllMusicFolders()
      
      for (const folder of allFolders) {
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

      // 7. Salvar arquivo automaticamente na pasta de backups (sem dialog)
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19)
      const fileName = `backup-${timestamp}.mmosinal`
      const filePath = join(this.getBackupPath(), fileName)
      
      writeFileSync(filePath, zipContent)

      console.log(`Backup created successfully: ${filePath}`)
      console.log(`Files included: ${totalFileCount}`)
      console.log(`Database size: ${metadata.database_size} bytes`)

      // Verificar disponibilidade do cloud backup
      const cloudAvailable = await cloudBackupService.isServiceAvailable()

      return { 
        success: true, 
        filePath,
        r2Available: cloudAvailable
      }
    } catch (error) {
      console.error('Error creating backup:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }

  async createAutoBackup(): Promise<{ success: boolean; filePath?: string; error?: string; r2Upload?: any }> {
    try {
      const zip = new JSZip()
      let totalFileCount = 0

      // 1. Backup do banco de dados
      const dbPath = this.getDatabasePath()
      if (existsSync(dbPath)) {
        const dbContent = readFileSync(dbPath)
        zip.file('database/mmosinal.db', dbContent)
      }

      // 2. Backup de todas as pastas de música (padrão + customizadas)
      const musicPath = this.getMusicPath()
      const allFolders = await this.getAllMusicFolders()
      
      for (const folder of allFolders) {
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

      // 8. Upload para R2 se licenciado
      let r2UploadResult = null
      try {
        console.log('Attempting backup upload to cloud...')
        r2UploadResult = await cloudBackupService.uploadBackup(filePath, fileName)
        
        if (r2UploadResult.success) {
          console.log(`✅ Backup uploaded to cloud: ${r2UploadResult.backupId}`)
          
          // O SaaS já gerencia a persistência dos backups
          console.log(`📁 Cloud backup saved with ID: ${r2UploadResult.backupId}`)
        } else {
          console.log(`⚠️ Cloud backup skipped: ${r2UploadResult.error}`)
        }
      } catch (error) {
        console.warn('Cloud backup failed:', error)
        r2UploadResult = {
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
          uploadedAt: new Date().toISOString()
        }
      }

      return { 
        success: true, 
        filePath,
        r2Upload: r2UploadResult
      }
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

  async restoreBackup(): Promise<{ success: boolean; error?: string; stats?: { filesRestored: number; foldersRestored: number } }> {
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

  async restoreBackupWithRestart(backupPath?: string): Promise<{ success: boolean; error?: string; willRestart?: boolean }> {
    try {
      let filePath = backupPath
      
      if (!filePath) {
        const selection = await this.selectBackupFile()
        if (!selection.success || !selection.filePath) {
          return { success: false, error: selection.error }
        }
        filePath = selection.filePath
      }

      const restoreResult = await this.restoreFromFile(filePath)
      
      if (restoreResult.success) {
        // Schedule app restart after a brief delay
        console.log('Scheduling application restart in 2 seconds...')
        setTimeout(() => {
          app.relaunch()
          app.exit(0)
        }, 2000)
        
        return { 
          success: true, 
          willRestart: true,
          error: undefined
        }
      } else {
        return restoreResult
      }
    } catch (error) {
      console.error('Error in restore with restart:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }

  setMainWindow(window: BrowserWindow | null): void {
    this.mainWindow = window
  }

  private emitProgress(progress: RestoreProgressInfo): void {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send('backup-restore-progress', progress)
      console.log(`🔄 Restore Progress: [${progress.progress}%] ${progress.stage} - ${progress.message}`)
    }
  }

  async restoreFromFileWithProgress(backupPath: string): Promise<{ success: boolean; error?: string; stats?: { filesRestored: number; foldersRestored: number } }> {
    let restoredFiles = 0
    let restoredFolders = 0
    
    try {
      console.log('Starting backup restore process with progress tracking...')
      
      // 1. Validação (0-10%)
      this.emitProgress({
        stage: 'validation',
        message: 'Validando arquivo de backup...',
        progress: 0
      })
      
      const validation = await this.validateBackup(backupPath)
      if (!validation.valid) {
        return { success: false, error: validation.error }
      }

      this.emitProgress({
        stage: 'validation',
        message: 'Backup validado com sucesso',
        progress: 10
      })

      // 2. Carregar ZIP (10-15%)
      this.emitProgress({
        stage: 'database',
        message: 'Carregando arquivo de backup...',
        progress: 15
      })
      
      const zipContent = readFileSync(backupPath)
      const zip = await JSZip.loadAsync(zipContent)
      
      // 3. Fechar banco de dados (15-20%)
      this.emitProgress({
        stage: 'database',
        message: 'Preparando banco de dados...',
        progress: 20
      })
      
      database.close()

      // 4. Restaurar banco de dados (20-30%)
      this.emitProgress({
        stage: 'database',
        message: 'Restaurando banco de dados...',
        progress: 25
      })
      
      const dbFile = zip.file('database/mmosinal.db')
      
      if (dbFile) {
        const dbContent = await dbFile.async('nodebuffer')
        const dbPath = this.getDatabasePath()
        
        if (existsSync(dbPath)) {
          require('fs').unlinkSync(dbPath)
        }
        
        writeFileSync(dbPath, dbContent)
        
        this.emitProgress({
          stage: 'database',
          message: 'Banco de dados restaurado',
          progress: 30
        })
      } else {
        await database.initialize()
        return { success: false, error: 'Nenhum arquivo de banco de dados encontrado no backup.' }
      }

      // 5. Limpeza de pastas existentes (30-40%)
      this.emitProgress({
        stage: 'cleanup',
        message: 'Limpando pastas de música existentes...',
        progress: 35
      })
      
      const musicPath = this.getMusicPath()
      const existingFolders = await this.getAllMusicFolders()
      
      for (let i = 0; i < existingFolders.length; i++) {
        const folder = existingFolders[i]
        const folderPath = join(musicPath, folder)
        if (existsSync(folderPath)) {
          require('fs').rmSync(folderPath, { recursive: true, force: true })
        }
        
        this.emitProgress({
          stage: 'cleanup',
          message: `Limpeza concluída: ${folder}`,
          progress: 35 + (5 * (i + 1) / existingFolders.length)
        })
      }

      // 6. Restaurar arquivos de música (40-85%)
      this.emitProgress({
        stage: 'extraction',
        message: 'Iniciando restauração de músicas...',
        progress: 40
      })
      
      const musicFiles = zip.folder('music')
      
      if (musicFiles) {
        const foldersInBackup = new Set<string>()
        const allFiles: Array<{ path: string; file: any }> = []
        
        // Coletar informações sobre o backup
        for (const relativePath in musicFiles.files) {
          // O relativePath já vem da pasta 'music', então precisamos remover 'music/' do início
          const cleanPath = relativePath.replace(/^music[\/\\]/, '')
          if (cleanPath) {  // Só processa se não está vazio após limpeza
            const pathParts = cleanPath.split(/[\/\\]/)
            if (pathParts.length > 1) {
              foldersInBackup.add(pathParts[0])
            }
          }
          
          if (!musicFiles.files[relativePath].dir) {
            allFiles.push({
              path: relativePath,
              file: musicFiles.files[relativePath]
            })
          }
        }
        
        this.emitProgress({
          stage: 'extraction',
          message: `Encontradas ${foldersInBackup.size} pastas com ${allFiles.length} arquivos`,
          progress: 45,
          totalFiles: allFiles.length
        })
        
        // Extrair todos os arquivos com progresso
        for (let i = 0; i < allFiles.length; i++) {
          const { path: relativePath, file: fileObj } = allFiles[i]
          
          const content = await fileObj.async('nodebuffer')
          // O relativePath já vem da pasta 'music', então precisamos remover 'music/' do início
          const cleanPath = relativePath.replace(/^music[\/\\]/, '')
          
          if (cleanPath) {  // Só processa se não está vazio após limpeza
            const fullPath = join(musicPath, cleanPath)
            const dirPath = require('path').dirname(fullPath)

            if (!existsSync(dirPath)) {
              mkdirSync(dirPath, { recursive: true })
            }
            
            writeFileSync(fullPath, content)
            restoredFiles++
            
            // Debug log para primeiras restaurações
            if (restoredFiles <= 3) {
              console.log(`📂 Progress restored file: ${relativePath} -> ${fullPath}`)
            }
          }
          
          // Emitir progresso a cada 5 arquivos ou nos últimos arquivos
          if (i % 5 === 0 || i === allFiles.length - 1) {
            this.emitProgress({
              stage: 'extraction',
              message: `Restaurando: ${require('path').basename(relativePath)}`,
              progress: 45 + (40 * (i + 1) / allFiles.length),
              filesProcessed: i + 1,
              totalFiles: allFiles.length
            })
          }
        }
        
        restoredFolders = foldersInBackup.size
      }

      // 7. Reinicializar banco (85-90%)
      this.emitProgress({
        stage: 'verification',
        message: 'Reinicializando banco de dados...',
        progress: 90
      })
      
      await database.initialize()
      
      // Aguardar e verificar se a conexão está funcionando
      let connectionRetries = 0
      const maxConnectionRetries = 5
      
      while (connectionRetries < maxConnectionRetries) {
        await new Promise(resolve => setTimeout(resolve, 500))
        
        if (database.testConnection()) {
          console.log('✅ Database connection verified (with progress)')
          break
        } else {
          connectionRetries++
          console.warn(`⚠️ Database connection test failed (attempt ${connectionRetries}/${maxConnectionRetries}) - with progress`)
          
          if (connectionRetries < maxConnectionRetries) {
            // Tentar reinicializar novamente
            await database.initialize()
          }
        }
      }

      // 7.5. Marcar app como inicializado (evita mostrar welcome screen novamente)
      if (database.testConnection()) {
        try {
          database.setSetting('app_initialized', '1')
          console.log('✅ App marked as initialized after restore (with progress)')
        } catch (error) {
          console.warn('⚠️ Failed to mark app as initialized:', error)
        }
      } else {
        console.warn('⚠️ Skipping app initialization marking due to database connection issues (with progress)')
      }

      // 8. Verificação de integridade (90-95%)
      this.emitProgress({
        stage: 'verification',
        message: 'Verificando integridade da restauração...',
        progress: 95
      })
      
      const verificationResult = await this.verifyRestoreIntegrity()
      if (!verificationResult.valid) {
        console.warn('Verificação encontrou problemas:', verificationResult.issues)
      }

      // 9. Concluído (100%)
      this.emitProgress({
        stage: 'complete',
        message: `Restauração concluída! ${restoredFiles} arquivos em ${restoredFolders} pastas`,
        progress: 100,
        filesProcessed: restoredFiles,
        totalFiles: restoredFiles
      })
      
      return { 
        success: true, 
        stats: { 
          filesRestored: restoredFiles, 
          foldersRestored: restoredFolders 
        } 
      }
      
    } catch (error) {
      console.error('❌ Error during restore:', error)
      
      this.emitProgress({
        stage: 'complete',
        message: `Erro durante a restauração: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        progress: 0
      })
      
      try {
        await database.initialize()
      } catch (dbError) {
        console.error('❌ Failed to restore database connection:', dbError)
      }
      
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
        stats: {
          filesRestored: restoredFiles,
          foldersRestored: restoredFolders
        }
      }
    }
  }

  async restoreFromFile(backupPath: string): Promise<{ success: boolean; error?: string; stats?: { filesRestored: number; foldersRestored: number } }> {
    let restoredFiles = 0
    let restoredFolders = 0
    
    try {
      console.log('Starting backup restore process...')
      
      // 1. Validar o arquivo de backup primeiro
      const validation = await this.validateBackup(backupPath)
      if (!validation.valid) {
        return { success: false, error: validation.error }
      }

      // 2. Carregar o ZIP do backup
      console.log('Loading backup file...')
      const zipContent = readFileSync(backupPath)
      const zip = await JSZip.loadAsync(zipContent)
      
      // 3. Fechar a conexão com o banco de dados para liberar o arquivo
      console.log('Closing database connection...')
      database.close()

      // 4. Restaurar o arquivo do banco de dados
      console.log('Restoring database...')
      const dbFile = zip.file('database/mmosinal.db')
      
      if (dbFile) {
        const dbContent = await dbFile.async('nodebuffer')
        const dbPath = this.getDatabasePath()
        
        // Remove o arquivo antigo se existir
        if (existsSync(dbPath)) {
          require('fs').unlinkSync(dbPath)
        }
        
        writeFileSync(dbPath, dbContent)
        console.log('✅ Database restored successfully')
      } else {
        // Se não houver arquivo de DB no backup, reabre a conexão e falha
        await database.initialize()
        return { success: false, error: 'Nenhum arquivo de banco de dados encontrado no backup.' }
      }

      // 5. Preparar restauração de músicas - limpar todas as pastas existentes
      console.log('Preparing music folders for restore...')
      const musicPath = this.getMusicPath()
      
      // Obter todas as pastas de música existentes (antes da restauração)
      const existingFolders = await this.getAllMusicFolders()
      console.log(`Found ${existingFolders.length} existing music folders to clean`)
      
      // Limpar TODAS as pastas existentes (padrão + customizadas)
      for (const folder of existingFolders) {
        const folderPath = join(musicPath, folder)
        if (existsSync(folderPath)) {
          require('fs').rmSync(folderPath, { recursive: true, force: true })
          console.log(`🗑️ Cleaned existing folder: ${folder}`)
        }
      }

      // 6. Restaurar arquivos de música do backup (apenas arquivos que começam com music/)
      console.log('Restoring music files...')
      const allZipFiles = Object.keys(zip.files)
      const musicFiles = allZipFiles.filter(path => 
        (path.startsWith('music/') || path.startsWith('music\\')) && 
        !path.endsWith('/') && !path.endsWith('\\') &&
        !zip.files[path].dir
      )
      
      if (musicFiles.length > 0) {
        const foldersInBackup = new Set<string>()
        
        // Coletar pastas de música
        for (const musicFilePath of musicFiles) {
          const cleanPath = musicFilePath.replace(/^music[\/\\]/, '')
          if (cleanPath) {
            const pathParts = cleanPath.split(/[\/\\]/)
            if (pathParts.length > 1) {
              foldersInBackup.add(pathParts[0])
            }
          }
        }
        
        console.log(`Found ${foldersInBackup.size} music folders in backup: ${Array.from(foldersInBackup).join(', ')}`)
        
        // Restaurar apenas arquivos de música
        for (const musicFilePath of musicFiles) {
          const fileObj = zip.files[musicFilePath]
          const content = await fileObj.async('nodebuffer')
          
          // Remover o prefixo 'music/' ou 'music\' do caminho
          const cleanPath = musicFilePath.replace(/^music[\/\\]/, '')
          
          if (cleanPath) {
            const fullPath = join(musicPath, cleanPath)
            const dirPath = require('path').dirname(fullPath)

            // Criar diretório se não existir
            if (!existsSync(dirPath)) {
              mkdirSync(dirPath, { recursive: true })
            }
            
            writeFileSync(fullPath, content)
            restoredFiles++
            
            if (restoredFiles % 10 === 0) {
              console.log(`📁 Restored ${restoredFiles} music files...`)
            }
            
            // Debug log para primeiras restaurações
            if (restoredFiles <= 3) {
              console.log(`📂 Restored music file: ${musicFilePath} -> ${fullPath}`)
            }
          }
        }
        
        restoredFolders = foldersInBackup.size
        console.log(`✅ Music restoration complete: ${restoredFiles} files in ${restoredFolders} folders`)
      } else {
        console.log('ℹ️ No music files found in backup')
      }

      // 7. Reinicializar banco de dados
      console.log('Reinitializing database...')
      await database.initialize()
      
      // Aguardar e verificar se a conexão está funcionando
      let connectionRetries = 0
      const maxConnectionRetries = 5
      
      while (connectionRetries < maxConnectionRetries) {
        await new Promise(resolve => setTimeout(resolve, 500))
        
        if (database.testConnection()) {
          console.log('✅ Database connection verified')
          break
        } else {
          connectionRetries++
          console.warn(`⚠️ Database connection test failed (attempt ${connectionRetries}/${maxConnectionRetries})`)
          
          if (connectionRetries < maxConnectionRetries) {
            // Tentar reinicializar novamente
            await database.initialize()
          }
        }
      }

      if (connectionRetries >= maxConnectionRetries) {
        console.error('❌ Failed to establish database connection after multiple attempts')
        // Continue anyway, but mark the failure
      }

      // 8. Marcar app como inicializado (evita mostrar welcome screen novamente)
      if (database.testConnection()) {
        try {
          database.setSetting('app_initialized', '1')
          console.log('✅ App marked as initialized after restore')
        } catch (error) {
          console.warn('⚠️ Failed to mark app as initialized:', error)
        }
      } else {
        console.warn('⚠️ Skipping app initialization marking due to database connection issues')
      }

      // 9. Verificar integridade da restauração
      const verificationResult = await this.verifyRestoreIntegrity()
      if (!verificationResult.valid) {
        console.warn('⚠️ Restore verification found issues:', verificationResult.issues)
      } else {
        console.log('✅ Restore verification passed')
      }

      console.log('🎉 Restore process completed successfully!')
      
      return { 
        success: true, 
        stats: { 
          filesRestored: restoredFiles, 
          foldersRestored: restoredFolders 
        } 
      }
      
    } catch (error) {
      console.error('❌ Error during restore:', error)
      
      // Tentar reabrir a conexão do banco em caso de erro
      try {
        await database.initialize()
        console.log('✅ Database connection restored after error')
      } catch (dbError) {
        console.error('❌ Failed to restore database connection:', dbError)
      }
      
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
        stats: {
          filesRestored: restoredFiles,
          foldersRestored: restoredFolders
        }
      }
    }
  }

  private isValidAudioFile(fileName: string, fileContent: Buffer): boolean {
    const allowedExtensions = ['.mp3', '.wav', '.m4a', '.ogg', '.flac']
    const ext = fileName.toLowerCase().substring(fileName.lastIndexOf('.'))
    
    if (!allowedExtensions.includes(ext)) {
      return false
    }
    
    // Check file magic numbers (first few bytes)
    const magicNumbers: Record<string, number[][]> = {
      '.mp3': [[0x49, 0x44, 0x33], [0xFF, 0xFB], [0xFF, 0xF3], [0xFF, 0xF2]], // ID3, MP3 frames
      '.wav': [[0x52, 0x49, 0x46, 0x46]], // RIFF
      '.m4a': [[0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x4D, 0x34, 0x41]], // ftyp M4A
      '.ogg': [[0x4F, 0x67, 0x67, 0x53]], // OggS
      '.flac': [[0x66, 0x4C, 0x61, 0x43]] // fLaC
    }
    
    const expectedMagic = magicNumbers[ext]
    if (expectedMagic) {
      return expectedMagic.some(magic => {
        if (fileContent.length < magic.length) return false
        return magic.every((byte, index) => fileContent[index] === byte)
      })
    }
    
    return false
  }
  
  private isValidSQLiteFile(fileContent: Buffer): boolean {
    // SQLite file magic number: "SQLite format 3\000"
    const sqliteMagic = [0x53, 0x51, 0x4C, 0x69, 0x74, 0x65, 0x20, 0x66, 0x6F, 0x72, 0x6D, 0x61, 0x74, 0x20, 0x33, 0x00]
    
    if (fileContent.length < sqliteMagic.length) {
      return false
    }
    
    return sqliteMagic.every((byte, index) => fileContent[index] === byte)
  }

  async validateBackup(filePath: string): Promise<{ valid: boolean; metadata?: BackupMetadata; error?: string }> {
    try {
      console.log('🔍 Validating backup file:', filePath)
      const zipContent = readFileSync(filePath)
      console.log('📦 ZIP file loaded, size:', zipContent.length, 'bytes')
      
      const zip = await JSZip.loadAsync(zipContent)
      console.log('📋 ZIP contents:', Object.keys(zip.files))

      const metadataFile = zip.file('metadata.json')
      if (!metadataFile) {
        console.log('❌ Metadata file not found')
        return { valid: false, error: 'Metadata não encontrado no backup' }
      }
      console.log('✅ Metadata file found')

      const metadataContent = await metadataFile.async('string')
      console.log('📄 Metadata content:', metadataContent.substring(0, 200) + '...')
      const metadata: BackupMetadata = JSON.parse(metadataContent)
      console.log('✅ Metadata parsed successfully')

      // Verificações básicas de estrutura
      const dbFile = zip.file('database/mmosinal.db')
      const hasSettings = zip.file('settings/app-settings.json') !== null
      
      console.log('🔍 Structure check:')
      console.log('  - Database file:', dbFile ? '✅ Found' : '❌ Missing')
      console.log('  - Settings file:', hasSettings ? '✅ Found' : '❌ Missing')

      if (!dbFile || !hasSettings) {
        const missing = []
        if (!dbFile) missing.push('database/mmosinal.db')
        if (!hasSettings) missing.push('settings/app-settings.json')
        console.log('❌ Missing essential files:', missing)
        return { valid: false, error: `Backup incompleto: arquivos essenciais ausentes (${missing.join(', ')})` }
      }

      // Validação de segurança: verificar conteúdo do banco de dados
      console.log('🔍 Validating database file...')
      const dbContent = await dbFile.async('nodebuffer')
      console.log('📊 Database file size:', dbContent.length, 'bytes')
      
      if (!this.isValidSQLiteFile(dbContent)) {
        console.log('❌ Database validation failed - not a valid SQLite file')
        return { valid: false, error: 'Arquivo de banco de dados inválido ou corrompido' }
      }
      console.log('✅ Database file is valid SQLite')

      // Validação de segurança: verificar apenas arquivos de música na pasta music/
      const allFiles = Object.keys(zip.files)
      const musicFiles = allFiles.filter(path => path.startsWith('music/') && !path.endsWith('/'))
      
      if (musicFiles.length > 0) {
        const suspiciousFiles: string[] = []
        
        for (const musicFilePath of musicFiles) {
          const fileObj = zip.files[musicFilePath]
          
          if (!fileObj.dir) {
            const fileName = musicFilePath.split('/').pop() || ''
            const fileContent = await fileObj.async('nodebuffer')
            
            // Verificar se é um arquivo de áudio válido
            if (!this.isValidAudioFile(fileName, fileContent)) {
              suspiciousFiles.push(`${fileName} (não é arquivo de áudio válido)`)
            }
            
            // Verificar nomes suspeitos (executáveis)
            const suspiciousNames = ['.exe', '.bat', '.cmd', '.ps1', '.sh', '.scr', '.com', '.pif']
            if (suspiciousNames.some(ext => fileName.toLowerCase().includes(ext))) {
              suspiciousFiles.push(`${fileName} (extensão potencialmente perigosa)`)
            }
          }
        }
        
        if (suspiciousFiles.length > 0) {
          return { 
            valid: false, 
            error: `Arquivos suspeitos encontrados no backup: ${suspiciousFiles.slice(0, 5).join(', ')}${suspiciousFiles.length > 5 ? ` e mais ${suspiciousFiles.length - 5} outros` : ''}` 
          }
        }
      }

      // Verificar caminhos suspeitos no ZIP
      const allPaths = Object.keys(zip.files)
      const legitimatePaths = [
        'metadata.json',
        'database/mmosinal.db',
        'settings/app-settings.json',
        'logs/execution.log'
      ]
      
      const suspiciousPaths = allPaths.filter(path => {
        // Ignorar arquivos legítimos do backup
        if (legitimatePaths.includes(path)) return false
        // Ignorar pastas da música (aceitar tanto / quanto \)
        if (path.startsWith('music/') || path.startsWith('music\\')) return false
        // Ignorar diretórios vazios
        if (path.endsWith('/') || path.endsWith('\\')) return false
        
        // Verificar caminhos perigosos
        return (
          path.includes('..') || // Path traversal
          path.startsWith('/') || // Absolute paths
          // Remover verificação de backslash pois é normal no Windows
          path.toLowerCase().includes('system') ||
          path.toLowerCase().includes('windows') ||
          path.toLowerCase().includes('program')
        )
      })
      
      if (suspiciousPaths.length > 0) {
        console.log('❌ Suspicious paths found:', suspiciousPaths.slice(0, 5))
        return { 
          valid: false, 
          error: `Caminhos suspeitos encontrados no backup: ${suspiciousPaths.slice(0, 3).join(', ')}` 
        }
      }

      console.log('✅ All validations passed - backup is valid')
      return { valid: true, metadata }
    } catch (error) {
      console.error('❌ Backup validation error:', error)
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
      loggingService.info(`Auto backup started with ${backupInterval}h interval`, 'BACKUP_SERVICE')
    } catch (error: any) {
      console.error('Error starting auto backup:', error)
      loggingService.error('Error starting auto backup', 'BACKUP_SERVICE', { error: error.message })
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
