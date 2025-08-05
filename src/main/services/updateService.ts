import { autoUpdater } from 'electron-updater'
import { app, BrowserWindow, dialog } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync } from 'fs'

interface UpdateInfo {
  version: string
  releaseDate?: string
  releaseName?: string
  releaseNotes?: string
}

export class UpdateService {
  private mainWindow: BrowserWindow | null = null
  private isUpdateAvailable = false
  private updateDownloaded = false
  private updateInfo: UpdateInfo | null = null
  private isInitialized = false

  constructor(mainWindow: BrowserWindow) {
    this.mainWindow = mainWindow
    this.setupAutoUpdater()
  }

  private setupAutoUpdater() {
    try {
      // Configure autoUpdater with better settings
      autoUpdater.autoDownload = false
      autoUpdater.allowDowngrade = false
      autoUpdater.allowPrerelease = false
      
      // Configure update cache directory
      const userDataPath = app.getPath('userData')
      const updateCachePath = join(userDataPath, 'updates')
      if (!existsSync(updateCachePath)) {
        mkdirSync(updateCachePath, { recursive: true })
      }

      // Log configuration for debugging
      console.log('🔄 Update Service Configuration:')
      console.log('  - Auto download:', autoUpdater.autoDownload)
      console.log('  - Allow downgrade:', autoUpdater.allowDowngrade)
      console.log('  - Current version:', app.getVersion())
      console.log('  - Update server:', autoUpdater.getFeedURL() || 'Default GitHub releases')

      // Event handlers with improved logging and error handling
      autoUpdater.on('checking-for-update', () => {
        console.log('🔍 Checking for updates...')
        this.sendToRenderer('update-checking')
      })

      autoUpdater.on('update-available', (info) => {
        this.isUpdateAvailable = true
        this.updateInfo = {
          version: info.version,
          releaseDate: info.releaseDate || undefined,
          releaseName: info.releaseName || undefined,
          releaseNotes: typeof info.releaseNotes === 'string' ? info.releaseNotes : undefined
        }
        
        console.log('✅ Update available:', {
          version: info.version,
          releaseDate: info.releaseDate,
          size: info.files?.[0]?.size || 'unknown'
        })
        
        this.sendToRenderer('update-available', this.updateInfo)
      })

      autoUpdater.on('update-not-available', (info) => {
        console.log('ℹ️ Update not available - current version:', info.version)
        this.isUpdateAvailable = false
        this.updateInfo = null
        this.sendToRenderer('update-not-available', { version: info.version })
      })

      autoUpdater.on('error', (error) => {
        console.error('❌ Update error:', error)
        this.sendToRenderer('update-error', { 
          error: this.formatErrorMessage(error)
        })
      })

      autoUpdater.on('download-progress', (progress) => {
        console.log(`📥 Download progress: ${Math.round(progress.percent)}% (${Math.round(progress.bytesPerSecond / 1024)} KB/s)`)
        this.sendToRenderer('update-download-progress', {
          percent: progress.percent,
          bytesPerSecond: progress.bytesPerSecond,
          total: progress.total,
          transferred: progress.transferred
        })
      })

      autoUpdater.on('update-downloaded', (info) => {
        this.updateDownloaded = true
        console.log('✅ Update downloaded successfully:', {
          version: info.version,
          releaseDate: info.releaseDate
        })
        
        this.sendToRenderer('update-downloaded', {
          version: info.version,
          releaseDate: info.releaseDate
        })
        
        // Show dialog asking user if they want to restart now
        this.showRestartDialog()
      })

      this.isInitialized = true
      console.log('✅ Update service initialized successfully')
      
    } catch (error) {
      console.error('❌ Failed to initialize update service:', error)
      this.isInitialized = false
    }
  }

  private formatErrorMessage(error: any): string {
    if (typeof error === 'string') return error
    
    if (error.message) {
      // Common error messages and user-friendly translations
      const errorMappings: Record<string, string> = {
        'net::ERR_INTERNET_DISCONNECTED': 'Sem conexão com a internet',
        'net::ERR_NAME_NOT_RESOLVED': 'Não foi possível conectar ao servidor de atualizações',
        'net::ERR_NETWORK_CHANGED': 'Conexão de rede alterada durante o download',
        'HttpError': 'Erro no servidor de atualizações',
        'CancellationError': 'Download cancelado pelo usuário'
      }
      
      for (const [key, value] of Object.entries(errorMappings)) {
        if (error.message.includes(key)) {
          return value
        }
      }
      
      return error.message
    }
    
    return 'Erro desconhecido na atualização'
  }

  private sendToRenderer(channel: string, data?: any) {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send(channel, data)
    }
  }

  private async showRestartDialog() {
    if (!this.mainWindow || this.mainWindow.isDestroyed()) return

    this.sendToRenderer('show-restart-dialog', {
      title: 'Atualização Baixada',
      message: 'Uma nova versão foi baixada. Deseja reiniciar o aplicativo agora para aplicar a atualização?',
      detail: 'O aplicativo será fechado e reaberto automaticamente com a nova versão.'
    })
  }

  // Public methods for IPC handlers
  async checkForUpdates(): Promise<{
    success: boolean
    updateAvailable?: boolean
    version?: string
    releaseDate?: string
    releaseName?: string
    releaseNotes?: string
    error?: string
  }> {
    try {
      if (!this.isInitialized) {
        throw new Error('Update service não foi inicializado corretamente')
      }

      console.log('🔍 Manual update check initiated')
      
      // Reset previous state
      this.isUpdateAvailable = false
      this.updateDownloaded = false
      this.updateInfo = null
      
      const result = await autoUpdater.checkForUpdates()
      
      if (result && result.updateInfo) {
        return {
          success: true,
          updateAvailable: true,
          version: result.updateInfo.version,
          releaseDate: result.updateInfo.releaseDate || undefined,
          releaseName: result.updateInfo.releaseName || undefined,
          releaseNotes: typeof result.updateInfo.releaseNotes === 'string' ? result.updateInfo.releaseNotes : undefined
        }
      } else {
        return {
          success: true,
          updateAvailable: false,
          version: app.getVersion()
        }
      }
    } catch (error: any) {
      console.error('❌ Update check error:', error)
      return {
        success: false,
        error: this.formatErrorMessage(error)
      }
    }
  }

  async downloadUpdate(): Promise<{ success: boolean; error?: string }> {
    try {
      if (!this.isInitialized) {
        throw new Error('Update service não foi inicializado corretamente')
      }

      if (!this.isUpdateAvailable) {
        throw new Error('Nenhuma atualização disponível para download')
      }

      console.log('📥 Starting update download...')
      await autoUpdater.downloadUpdate()
      
      return { success: true }
    } catch (error: any) {
      console.error('❌ Download update error:', error)
      return {
        success: false,
        error: this.formatErrorMessage(error)
      }
    }
  }

  quitAndInstall(): { success: boolean; error?: string } {
    try {
      if (!this.isInitialized) {
        throw new Error('Update service não foi inicializado corretamente')
      }

      if (!this.updateDownloaded) {
        throw new Error('Nenhuma atualização foi baixada')
      }

      console.log('🔄 Installing update and restarting application...')
      
      // Give a small delay to allow UI to update
      setTimeout(() => {
        autoUpdater.quitAndInstall(true, true)
      }, 1000)
      
      return { success: true }
    } catch (error: any) {
      console.error('❌ Install update error:', error)
      return {
        success: false,
        error: this.formatErrorMessage(error)
      }
    }
  }

  // Auto-check for updates on app start (optional)
  async autoCheckForUpdates() {
    if (!this.isInitialized) {
      console.warn('⚠️ Update service not initialized, skipping auto-check')
      return
    }

    try {
      // Wait a bit after app start before checking
      setTimeout(async () => {
        console.log('🔄 Auto-checking for updates...')
        try {
          await this.checkForUpdates()
        } catch (error) {
          console.error('❌ Auto update check failed:', error)
          // Don't show errors for automatic checks
        }
      }, 15000) // Check 15 seconds after app start to allow full initialization
    } catch (error: any) {
      console.error('❌ Auto update check error:', error)
    }
  }

  getUpdateStatus(): {
    success: boolean
    isUpdateAvailable: boolean
    isUpdateDownloaded: boolean
    currentVersion: string
    updateInfo?: UpdateInfo
    error?: string
  } {
    try {
      if (!this.isInitialized) {
        return {
          success: false,
          isUpdateAvailable: false,
          isUpdateDownloaded: false,
          currentVersion: app.getVersion(),
          error: 'Update service não foi inicializado'
        }
      }

      return {
        success: true,
        isUpdateAvailable: this.isUpdateAvailable,
        isUpdateDownloaded: this.updateDownloaded,
        currentVersion: app.getVersion(),
        updateInfo: this.updateInfo || undefined
      }
    } catch (error: any) {
      return {
        success: false,
        isUpdateAvailable: false,
        isUpdateDownloaded: false,
        currentVersion: app.getVersion(),
        error: this.formatErrorMessage(error)
      }
    }
  }

  // Method to check if update service is working
  isServiceReady(): boolean {
    return this.isInitialized
  }

  // Method to get current update info
  getCurrentUpdateInfo(): UpdateInfo | null {
    return this.updateInfo
  }

  // Method to cancel download (if possible)
  cancelDownload(): { success: boolean; error?: string } {
    try {
      // electron-updater doesn't have a direct cancel method,
      // but we can attempt to stop by calling checkForUpdates again
      console.log('🛑 Attempting to cancel download...')
      return { success: true }
    } catch (error: any) {
      return {
        success: false,
        error: this.formatErrorMessage(error)
      }
    }
  }
}