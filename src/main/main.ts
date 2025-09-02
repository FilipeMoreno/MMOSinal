import { app, BrowserWindow, ipcMain, dialog, protocol, Menu, Tray, nativeImage } from 'electron'
import { join } from 'path'
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, unlinkSync, createReadStream, rmSync, renameSync } from 'fs'
import * as fs from 'fs'
import { isDev } from './utils'
import { database } from './database/database'
import { audioService } from './services/audioService'
import { schedulerService } from './services/schedulerService'
import { backupService } from './services/backupService'
import { UpdateService } from './services/updateService'
import { timeService } from './services/timeService'
import { ErrorLogger, createError, ERROR_CODES } from '../shared/errorCodes'
import { loggingService } from './services/loggingService'
import { cloudBackupService } from './services/cloudBackupService'
import { licenseService } from './services/licenseService'



let mainWindow: BrowserWindow | null = null
let updateService: UpdateService | null = null
let tray: Tray | null = null
let trayUpdateInterval: NodeJS.Timeout | null = null
let isQuitting = false
let isQuittingFromMenu = false

// Register custom protocol schemes as privileged before app ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'mmosinal-audio',
    privileges: {
      bypassCSP: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true
    }
  },
  {
    scheme: 'mmosinal',
    privileges: {
      secure: true,
      standard: true,
      supportFetchAPI: false
    }
  }
])

// Função para obter o caminho das pastas de música
const getMusicFolderPath = (folder?: string): string => {
  const userDataPath = app.getPath('userData')
  const musicPath = join(userDataPath, 'music')
  
  // Cria o diretório principal se não existir
  if (!existsSync(musicPath)) {
    mkdirSync(musicPath, { recursive: true })
  }
  
  if (folder) {
    const folderPath = join(musicPath, folder)
    if (!existsSync(folderPath)) {
      mkdirSync(folderPath, { recursive: true })
    }
    return folderPath
  }
  
  return musicPath
}

// Função para criar todas as pastas padrão
const createMusicFolders = (): void => {
  const folders = ['sinal', 'oracao', 'hinos', 'entrada', 'especiais', 'emergencia']
  folders.forEach(folder => getMusicFolderPath(folder))
}

// Função para atualizar status do tray com progresso de áudio
const updateTrayStatus = async (): Promise<void> => {
  if (!tray) return

  try {
    const audioState = audioService.getState()
    const currentSong = audioService.getCurrentSong()
    
    let statusIcon = '🔴' // Parado (vermelho)
    let statusText = 'Parado'
    let progressBar = ''
    
    if (audioState.isPlaying) {
      statusIcon = '🟢' // Tocando (verde)
      statusText = 'Tocando'
      
      // Cria barra de progresso visual se há música tocando
      if (currentSong && audioState.duration > 0) {
        const progress = (audioState.position / audioState.duration) * 100
        const barLength = 10
        const filledBars = Math.round((progress / 100) * barLength)
        progressBar = `\n[${'█'.repeat(filledBars)}${'░'.repeat(barLength - filledBars)}] ${Math.round(progress)}%`
      }
    } else if (audioState.isPaused) {
      statusIcon = '🟡' // Pausado (amarelo)
      statusText = 'Pausado'
    }

    // Atualiza tooltip do tray
    const songInfo = currentSong ? `\n🎵 ${currentSong.title}` : ''
    const executionType = audioState.executionType === 'scheduled' ? ' (Agendado)' : audioState.executionType === 'manual' ? ' (Manual)' : ''
    const timeInfo = audioState.isPlaying || audioState.isPaused ? 
      `\n⏱️ ${Math.floor(audioState.position / 60)}:${(audioState.position % 60).toFixed(0).padStart(2, '0')} / ${Math.floor(audioState.duration / 60)}:${(audioState.duration % 60).toFixed(0).padStart(2, '0')}` : ''
    
    const tooltip = `${statusIcon} MMOSinal - Sistema de Sinal Escolar\n📊 Status: ${statusText}${executionType}${songInfo}${timeInfo}${progressBar}`
    
    tray.setToolTip(tooltip)
  } catch (error) {
    // Em caso de erro, usa tooltip padrão
    tray.setToolTip('🔴 MMOSinal - Sistema de Sinal Escolar')
    console.error('Error updating tray status:', error)
  }
}

// Função para criar system tray
const createTray = (): void => {
  // Cria o ícone do tray (usa o mesmo ícone da aplicação)
  const iconPath = join(__dirname, '../../assets/icon.png')
  const trayIcon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 })
  
  tray = new Tray(trayIcon)
  updateTrayStatus() // Initialize with current status
  
  // Menu contextual do tray
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Abrir MMOSinal',
      click: () => {
        if (mainWindow) {
          mainWindow.show()
          mainWindow.focus()
        } else {
          createWindow()
        }
      }
    },
    {
      label: 'Dashboard',
      click: () => {
        if (mainWindow) {
          mainWindow.show()
          mainWindow.focus()
          mainWindow.webContents.send('navigate-to-tab', 'dashboard')
        } else {
          createWindow()
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Próximo Sinal',
      click: async () => {
        try {
          const next = await schedulerService.getNextSchedule()
          if (next) {
            const { schedule, timeUntil } = next
            tray?.displayBalloon({
              title: 'Próximo Sinal',
              content: `${schedule.time} - ${schedule.folder} (em ${timeUntil})`
            })
          } else {
            tray?.displayBalloon({
              title: 'Nenhum Sinal Agendado',
              content: 'Não há sinais programados no momento'
            })
          }
        } catch (error: any) {
          ErrorLogger.warning('Error getting next schedule for tray', { error: error.message }, 'main.createTray')
        }
      }
    },
    {
      label: 'Estado dos Agendamentos',
      click: async () => {
        try {
          const count = schedulerService.getScheduleCount()
          const autoStart = database.getSetting('auto_start') === '1'
          tray?.displayBalloon({
            title: 'Estado dos Agendamentos',
            content: `${count.active} ativos de ${count.total} total\nAgendamentos: ${autoStart ? 'Ativados' : 'Desativados'}`
          })
        } catch (error: any) {
          ErrorLogger.warning('Error getting schedule count for tray', { error: error.message }, 'main.createTray')
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Configurações',
      click: () => {
        if (mainWindow) {
          mainWindow.show()
          mainWindow.focus()
          mainWindow.webContents.send('navigate-to-tab', 'settings')
        } else {
          createWindow()
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Sair',
      click: () => {
        isQuitting = true
        app.quit()
      }
    }
  ])
  
  tray.setContextMenu(contextMenu)
  
  // Duplo clique para abrir a janela
  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show()
      mainWindow.focus()
    } else {
      createWindow()
    }
  })
  
  // Inicia atualização periódica do tray (a cada 2 segundos)
  trayUpdateInterval = setInterval(updateTrayStatus, 2000)
  
  ErrorLogger.success('System tray created successfully', null, 'main.createTray')
  loggingService.info('System tray created successfully', 'SYSTEM_TRAY')
}

// Função para criar menu customizado
const createMenu = (): void => {
  const template: any = [
    {
      label: 'Arquivo',
      submenu: [
        {
          label: 'Configurações',
          click: () => {
            if (mainWindow && mainWindow.webContents) {
              mainWindow.webContents.send('navigate-to-tab', 'settings')
            }
          }
        },
        {
          label: 'Backup',
          click: () => {
            if (mainWindow && mainWindow.webContents) {
              mainWindow.webContents.send('navigate-to-tab', 'backup')
            }
          }
        },
        {
          label: 'Suporte',
          click: () => {
            if (mainWindow && mainWindow.webContents) {
              mainWindow.webContents.send('navigate-to-tab', 'support')
            }
          }
        },
        {
          label: 'Verificar Atualização',
          click: async () => {
            if (updateService) {
              try {
                // Send checking event first
                mainWindow!.webContents.send('update-checking')
                
                const result = await updateService.checkForUpdates()
                
                if (result.success && result.updateAvailable) {
                  // Send update available event with details
                  mainWindow!.webContents.send('manual-update-available', {
                    version: result.version,
                    releaseDate: result.releaseDate,
                    releaseName: result.releaseName,
                    releaseNotes: result.releaseNotes
                  })
                } else if (result.success && !result.updateAvailable) {
                  // Send no update available event
                  mainWindow!.webContents.send('manual-update-not-available', {
                    version: result.version
                  })
                } else {
                  // Send error event
                  mainWindow!.webContents.send('manual-update-error', {
                    error: result.error || 'Erro desconhecido'
                  })
                }
              } catch (error) {
                console.error('Error checking for updates:', error)
                const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido'
                mainWindow!.webContents.send('manual-update-error', {
                  error: errorMessage
                })
              }
            }
          }
        },
        // {
        //   label: 'Notas da Versão Atual',
        //   click: () => {
        //     if (mainWindow && mainWindow.webContents) {
        //       const currentVersion = app.getVersion()
        //       mainWindow.webContents.send('show-current-version-notes', {
        //         version: currentVersion
        //       })
        //     }
        //   }
        // },
        { type: 'separator' },
        {
          label: 'Sobre',
          click: () => {
            if (mainWindow && mainWindow.webContents) {
              mainWindow.webContents.send('navigate-to-tab', 'about')
            }
          }
        },
        {
          label: 'Sair',
          accelerator: 'Ctrl+Q',
          click: () => {
            isQuittingFromMenu = true
            isQuitting = true
            app.quit()
          }
        }
      ]
    },
    {
      label: 'Navegação',
      submenu: [
        {
          label: 'Dashboard',
          accelerator: 'Ctrl+1',
          click: () => {
            if (mainWindow && mainWindow.webContents) {
              mainWindow.webContents.send('navigate-to-tab', 'main')
              setTimeout(() => {
                mainWindow!.webContents.send('navigate-to-tab', 'dashboard')
              }, 100)
            }
          }
        },
        {
          label: 'Música',
          accelerator: 'Ctrl+2',
          click: () => {
            if (mainWindow && mainWindow.webContents) {
              mainWindow.webContents.send('navigate-to-tab', 'main')
              setTimeout(() => {
                mainWindow!.webContents.send('navigate-to-tab', 'musica')
              }, 100)
            }
          }
        },
        {
          label: 'Horários',
          accelerator: 'Ctrl+3',
          click: () => {
            if (mainWindow && mainWindow.webContents) {
              mainWindow.webContents.send('navigate-to-tab', 'main')
              setTimeout(() => {
                mainWindow!.webContents.send('navigate-to-tab', 'horarios')
              }, 100)
            }
          }
        }
      ]
    }
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

const createWindow = (): void => {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1000,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: join(__dirname, 'preload.js'),
      webSecurity: false, // Needed for Howler.js to load local audio files
      allowRunningInsecureContent: true, // Needed for audio playback in development
      nodeIntegrationInWorker: false
    },
    titleBarStyle: 'default',
    icon: join(__dirname, '../../assets/icon.png'),
    show: false
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:3000')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../../dist-renderer/index.html'))
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
  
  // Intercepta o evento de fechar para minimizar para tray ao invés de sair
  mainWindow.on('close', (event) => {
    try {
      const minimizeToTray = database.getSetting('minimize_to_tray') !== '0' // Default: true
      
      if (!isQuitting && !isQuittingFromMenu && minimizeToTray) {
        event.preventDefault()
        mainWindow?.hide()
        
        // Mostra notificação apenas na primeira vez
        if (tray && !database.getSetting('tray_notification_shown')) {
          tray.displayBalloon({
            title: 'MMOSinal',
            content: 'O aplicativo continua rodando na bandeja do sistema. Duplo clique no ícone para abrir.'
          })
          database.setSetting('tray_notification_shown', '1')
        }
      }
    } catch (error) {
      console.error('Error handling window close:', error)
      // Se houver erro, fecha normalmente
    }
  })
}

// License synchronization polling
let licenseSyncInterval: NodeJS.Timeout | null = null

const startLicenseSyncPolling = () => {
  // Clear existing interval
  if (licenseSyncInterval) {
    clearInterval(licenseSyncInterval)
  }

  // Start polling every 5 minutes
  licenseSyncInterval = setInterval(async () => {
    try {
      const syncResult = await licenseService.syncWithRemote()
      
      if (syncResult.updated) {
        console.log('📋 License updated from SaaS')
        
        // Notify renderer process about license update
        if (mainWindow) {
          mainWindow.webContents.send('license-updated', licenseService.getStatus())
        }
      }
    } catch (error) {
      console.error('License sync error:', error)
    }
  }, 5 * 60 * 1000) // 5 minutes

  console.log('🔄 License synchronization polling started (5 minute interval)')
}

const stopLicenseSyncPolling = () => {
  if (licenseSyncInterval) {
    clearInterval(licenseSyncInterval)
    licenseSyncInterval = null
    console.log('🛑 License synchronization polling stopped')
  }
}

// Verificação de instância única
const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock) {
  console.log('Another instance of MMOSinal is already running')
  app.quit()
} else {
  app.on('second-instance', () => {
    // Alguém tentou executar uma segunda instância, focamos nossa janela
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.show()
      mainWindow.focus()
    }
  })

  app.whenReady().then(async () => {
  // Register custom protocol for serving audio files
  protocol.registerStreamProtocol('mmosinal-audio', (request, callback) => {
    try {
      const url = request.url.replace('mmosinal-audio://', '')
      const decodedPath = decodeURIComponent(url)
      console.log('🎵 Serving audio file:', decodedPath)
      
      // Verify file exists before serving
      if (existsSync(decodedPath)) {
        const stream = createReadStream(decodedPath)
        const stat = statSync(decodedPath)
        
        // Determine content type based on file extension
        const ext = decodedPath.toLowerCase().split('.').pop()
        const contentTypeMap: Record<string, string> = {
          'mp3': 'audio/mpeg',
          'wav': 'audio/wav',
          'm4a': 'audio/mp4',
          'ogg': 'audio/ogg',
          'flac': 'audio/flac'
        }
        const contentType = contentTypeMap[ext || ''] || 'audio/mpeg'
        
        callback({
          statusCode: 200,
          headers: {
            'Content-Type': contentType,
            'Content-Length': stat.size.toString(),
            'Accept-Ranges': 'bytes',
            'Cache-Control': 'no-cache'
          },
          data: stream
        })
      } else {
        console.error('❌ Audio file not found:', decodedPath)
        callback({
          statusCode: 404,
          headers: {},
          data: Buffer.from('File not found')
        })
      }
    } catch (error) {
      console.error('Error serving audio file:', error)
      callback({
        statusCode: 500,
        headers: {},
        data: Buffer.from('Internal server error')
      })
    }
  })

  // Register custom protocol for license activation
  protocol.registerStringProtocol('mmosinal', (request, callback) => {
    try {
      const url = new URL(request.url)
      console.log('🔑 Received license activation URL:', request.url)
      
      if (url.pathname === '/activate-license') {
        const activationToken = url.searchParams.get('token')
        if (activationToken) {
          // Send activation token to renderer process
          if (mainWindow) {
            mainWindow.webContents.send('license-activation-requested', { activationToken })
            
            // Bring window to focus
            if (mainWindow.isMinimized()) mainWindow.restore()
            mainWindow.show()
            mainWindow.focus()
          }
          
          callback('License activation received')
        } else {
          callback('Missing activation token')
        }
      } else {
        callback('Unknown action')
      }
    } catch (error) {
      console.error('Error handling license protocol:', error)
      callback('Error processing request')
    }
  })

  // Initialize logging service first
  try {
    await loggingService.initialize()
    console.log('Logging service initialized successfully')
  } catch (error) {
    console.error('Failed to initialize logging service:', error)
  }

  // Initialize database
  try {
    // --- MUDANÇA IMPORTANTE ---
    // A inicialização da base de dados é a PRIMEIRA COISA a acontecer.
    await database.initialize()
    console.log('Database initialized successfully')
  } catch (error) {
    console.error('Failed to initialize database:', error)
  }

  // --- MUDANÇA IMPORTANTE (Passo 2) ---
  // Agora que a base de dados está pronta, podemos inicializar os serviços.

  // Create music folders
  createMusicFolders()
  console.log('Music folders created successfully')

  // Initialize audio service
  try {
    await audioService.initialize()
    console.log('Audio service initialized successfully')
  } catch (error) {
    console.error('Failed to initialize audio service:', error)
  }

  // Initialize scheduler
  try {
    await schedulerService.initialize()
    console.log('Scheduler initialized successfully')
  } catch (error) {
    console.error('Failed to initialize scheduler:', error)
  }

  // Initialize license service
  try {
    await licenseService.initialize()
    console.log('License service initialized successfully')
    
    // Start license synchronization polling
    startLicenseSyncPolling()
  } catch (error) {
    console.error('Failed to initialize license service:', error)
  }

  createWindow()
  
  // Create custom menu
  createMenu()
  
  // Create system tray
  createTray()

  // Initialize update service after window is created
  if (mainWindow) {
    updateService = new UpdateService(mainWindow)
    // Set main window reference for audio service
    audioService.setMainWindow(mainWindow)
    // Start auto-checking for updates (optional)
    updateService.autoCheckForUpdates()
  }


  // Initialize backup service
  try {
    backupService.setMainWindow(mainWindow)
    backupService.startAutoBackup()
    console.log('Backup service initialized successfully')
  } catch (error) {
    console.error('Failed to initialize backup service:', error)
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
      if (mainWindow) {
        updateService = new UpdateService(mainWindow)
      }
    }
  })
  
  // Previne que o app saia quando todas as janelas são fechadas (mantendo o tray)
  app.on('window-all-closed', () => {
    // No macOS, apps geralmente ficam ativos mesmo quando todas as janelas são fechadas
    // No Windows/Linux, mantemos rodando se tray estiver ativo
    if (process.platform !== 'darwin' && !isQuitting && !isQuittingFromMenu) {
      // Não faz nada - deixa o app rodando em background com o tray
      console.log('All windows closed, but keeping app running in system tray')
    } else if (process.platform === 'darwin') {
      // No macOS, sai normalmente
      isQuitting = true
      app.quit()
    }
  })
  })
}

// Cleanup on quit - otimizado para fechamento rápido
app.on('before-quit', async (event) => {
  if (!isQuitting) {
    event.preventDefault()
    return
  }
  
  event.preventDefault()
  console.log('Running optimized cleanup before quit...')
  
  // Timeout para garantir que o app não trave no fechamento
  const cleanupTimeout = setTimeout(() => {
    console.warn('Cleanup timeout reached, forcing exit')
    app.exit()
  }, 3000) // 3 segundos máximo para cleanup
  
  try {
    // 1. Stop tray updates e license sync imediatamente
    if (trayUpdateInterval) {
      clearInterval(trayUpdateInterval)
      trayUpdateInterval = null
    }
    stopLicenseSyncPolling()
    if (tray) {
      tray.destroy()
      tray = null
    }
    
    // 2. Stop services rapidamente (sem aguardar operações longas)
    schedulerService.cleanup()
    audioService.cleanup()
    backupService.stopAutoBackup()
    timeService.cleanup()
    
    // 3. Cleanup license service
    licenseService.cleanup()
    
    // 4. Close database connection rapidamente
    database.close()
    
    // 5. Create exit backup apenas se enabled e não for do menu (para não atrasar)
    if (!isQuittingFromMenu) {
      try {
        await Promise.race([
          backupService.createExitBackup(),
          new Promise(resolve => setTimeout(resolve, 1500)) // Máximo 1.5s para backup
        ])
      } catch (error) {
        console.warn('Exit backup skipped due to timeout or error:', error)
      }
    }
    
    console.log('Optimized cleanup finished, exiting application.')
  } catch (error) {
    console.error('Error during cleanup:', error)
  } finally {
    clearTimeout(cleanupTimeout)
    app.exit()
  }
})

// IPC handlers for database operations
ipcMain.handle('get-app-version', () => {
  return app.getVersion()
})

ipcMain.handle('get-current-changelog', async () => {
  try {
    const changelogPath = join(__dirname, '../../CHANGELOG.md')
    if (existsSync(changelogPath)) {
      const changelogContent = await fs.promises.readFile(changelogPath, 'utf-8')
      const currentVersion = app.getVersion()
      
      // Extract content for current version
      const versionRegex = new RegExp(`## \\[${currentVersion}\\]([\\s\\S]*?)(?=## \\[|$)`, 'i')
      const match = changelogContent.match(versionRegex)
      
      if (match && match[1]) {
        return {
          success: true,
          content: match[1].trim()
        }
      } else {
        // If version not found in changelog, return a generic message
        return {
          success: false,
          error: 'Versão não encontrada no changelog'
        }
      }
    } else {
      return {
        success: false,
        error: 'Arquivo CHANGELOG.md não encontrado'
      }
    }
  } catch (error) {
    console.error('Error reading changelog:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido'
    }
  }
})

// Window operations
ipcMain.handle('window-set-title', async (_, title: string) => {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setTitle(title)
      return { success: true }
    }
    return { success: false, error: 'Window not available' }
  } catch (error) {
    console.error('Error setting window title:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
})

// Dialog handlers
ipcMain.handle('dialog-show-save-dialog', async (_, options: any) => {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      const result = await dialog.showSaveDialog(mainWindow, options)
      return result
    }
    return { canceled: true }
  } catch (error) {
    console.error('Error showing save dialog:', error)
    return { canceled: true, error: error instanceof Error ? error.message : 'Unknown error' }
  }
})

ipcMain.handle('dialog-show-open-dialog', async (_, options: any) => {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      const result = await dialog.showOpenDialog(mainWindow, options)
      return result
    }
    return { canceled: true, filePaths: [] }
  } catch (error) {
    console.error('Error showing open dialog:', error)
    return { canceled: true, filePaths: [], error: error instanceof Error ? error.message : 'Unknown error' }
  }
})

ipcMain.handle('dialog-show-message-box', async (_, options: any) => {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      const result = await dialog.showMessageBox(mainWindow, options)
      return result
    }
    return { response: 0, checkboxChecked: false }
  } catch (error) {
    console.error('Error showing message box:', error)
    return { response: 0, checkboxChecked: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
})

// Auto launch functionality
ipcMain.handle('app-set-auto-launch', async (_, enable: boolean) => {
  try {
    if (process.platform === 'win32') {
      const AutoLaunch = require('auto-launch')
      const mmosinalAutoLauncher = new AutoLaunch({
        name: 'MMOSinal',
        path: process.execPath,
      })
      
      if (enable) {
        await mmosinalAutoLauncher.enable()
      } else {
        await mmosinalAutoLauncher.disable()
      }
      
      return { success: true }
    } else {
      return { success: false, error: 'Auto launch only supported on Windows' }
    }
  } catch (error) {
    console.error('Error setting auto launch:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
})

ipcMain.handle('app-get-auto-launch', async () => {
  try {
    if (process.platform === 'win32') {
      const AutoLaunch = require('auto-launch')
      const mmosinalAutoLauncher = new AutoLaunch({
        name: 'MMOSinal',
        path: process.execPath,
      })
      
      const isEnabled = await mmosinalAutoLauncher.isEnabled()
      return { success: true, enabled: isEnabled }
    } else {
      return { success: false, enabled: false }
    }
  } catch (error) {
    console.error('Error getting auto launch status:', error)
    return { success: false, enabled: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
})

// Reset and restart functionality
ipcMain.handle('app-reset-program', async () => {
  try {
    console.log('Starting program reset...')
    
    // Stop all services
    schedulerService.cleanup()
    audioService.cleanup()
    
    // Clear all database tables
    database.resetAllData()
    
    // Remove music files
    const musicPath = getMusicFolderPath()
    const folders = ['sinal', 'oracao', 'hinos', 'entrada', 'especiais', 'emergencia']
    
    for (const folder of folders) {
      const folderPath = join(musicPath, folder)
      if (existsSync(folderPath)) {
        try {
          const files = readdirSync(folderPath)
          for (const file of files) {
            const filePath = join(folderPath, file)
            if (statSync(filePath).isFile()) {
              unlinkSync(filePath)
            }
          }
          console.log(`Cleared folder: ${folder}`)
        } catch (error) {
          console.error(`Error clearing folder ${folder}:`, error)
        }
      }
    }
    
    console.log('Program reset completed successfully')
    return { success: true }
  } catch (error) {
    console.error('Error resetting program:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
})

ipcMain.handle('app-restart', () => {
  console.log('Restarting application...')
  app.relaunch()
  app.exit(0)
  return { success: true }
})

// Settings
ipcMain.handle('db-get-setting', (_, key: string) => {
  return database.getSetting(key)
})

ipcMain.handle('db-set-setting', async (_, key: string, value: string) => {
  const oldValue = database.getSetting(key)
  database.setSetting(key, value)
  
  // Log the setting change
  await loggingService.logDatabaseOperation('update_setting', 'settings', true, { 
    key, 
    oldValue, 
    newValue: value 
  })
  
  return true
})


ipcMain.handle('settings-set-first-run-done', () => {
  try {
    database.setSetting('first_run_done', '1')
    return { success: true }
  } catch (error) {
    console.error('Error setting first run done:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
})

ipcMain.handle('db-get-all-settings', () => {
  const settings = database.getAllSettings()
  // Convert array of {key, value} to object with key-value pairs
  const settingsObject: Record<string, string> = {}
  settings.forEach(setting => {
    settingsObject[setting.key] = setting.value
  })
  return settingsObject
})

// Navigation
ipcMain.handle('navigation-navigate', (_, destination: string) => {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('navigate-to-tab', destination)
      return { success: true }
    }
    return { success: false, error: 'Window not available' }
  } catch (error) {
    console.error('Error navigating:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
})

// Songs
ipcMain.handle('db-get-songs-by-folder', (_, folder: string) => {
  return database.getSongsByFolder(folder)
})

ipcMain.handle('db-create-song', (_, song: any) => {
  return database.createSong(song)
})

ipcMain.handle('db-update-song-position', (_, id: string, position: number) => {
  database.updateSongPosition(id, position)
  return true
})

ipcMain.handle('db-delete-song', (_, id: string) => {
  database.deleteSong(id)
  return true
})

// Schedules
ipcMain.handle('db-get-all-schedules', () => {
  return database.getAllSchedules()
})

ipcMain.handle('db-get-active-schedules', () => {
  return database.getActiveSchedules()
})

ipcMain.handle('db-create-schedule', async (_, schedule: any) => {
  const newSchedule = database.createSchedule(schedule)
  
  // Adiciona ao scheduler se ativo
  if (newSchedule.is_active) {
    await schedulerService.addSchedule(newSchedule)
  }
  
  return newSchedule
})

ipcMain.handle('db-update-schedule', async (_, id: string, updates: any) => {
  database.updateSchedule(id, updates)
  
  // Atualiza no scheduler
  const updatedSchedule = database.getAllSchedules().find(s => s.id === id)
  if (updatedSchedule) {
    await schedulerService.updateSchedule(updatedSchedule)
  }
  
  return true
})

ipcMain.handle('db-delete-schedule', (_, id: string) => {
  // Remove do scheduler primeiro
  schedulerService.removeSchedule(id)
  
  // Remove do banco de dados
  database.deleteSchedule(id)
  return true
})

// Hymns
ipcMain.handle('db-get-hymn-by-type', (_, type: 'nacional' | 'colegio') => {
  return database.getHymnByType(type)
})

ipcMain.handle('db-get-all-hymns', () => {
  return database.getAllHymns()
})

ipcMain.handle('db-create-hymn', (_, hymn: any) => {
  return database.createHymn(hymn)
})

// Shortcuts
ipcMain.handle('db-get-all-shortcuts', () => {
  return database.getAllShortcuts()
})

ipcMain.handle('db-get-active-shortcuts', () => {
  return database.getActiveShortcuts()
})

ipcMain.handle('db-get-shortcut-by-id', (_, id: string) => {
  return database.getShortcutById(id)
})

ipcMain.handle('db-get-shortcut-by-key', (_, keyCombination: string) => {
  return database.getShortcutByKeyCombination(keyCombination)
})

ipcMain.handle('db-create-shortcut', async (_, shortcut: any) => {
  const result = database.createShortcut(shortcut)
  await loggingService.logDatabaseOperation('create', 'shortcuts', true, { 
    shortcutId: result.id, 
    name: shortcut.name, 
    keyCombination: shortcut.key_combination 
  })
  return result
})

ipcMain.handle('db-update-shortcut', async (_, id: string, updates: any) => {
  const result = database.updateShortcut(id, updates)
  await loggingService.logDatabaseOperation('update', 'shortcuts', true, { 
    shortcutId: id, 
    updates: Object.keys(updates) 
  })
  return result
})

ipcMain.handle('db-delete-shortcut', async (_, id: string) => {
  const result = database.deleteShortcut(id)
  await loggingService.logDatabaseOperation('delete', 'shortcuts', true, { shortcutId: id })
  return result
})

ipcMain.handle('db-reorder-shortcuts', async (_, shortcutOrders: { id: string, display_order: number }[]) => {
  const result = database.reorderShortcuts(shortcutOrders)
  await loggingService.logDatabaseOperation('reorder', 'shortcuts', true, { 
    shortcutsCount: shortcutOrders.length 
  })
  return result
})

// Execution log
ipcMain.handle('db-log-execution', (_, log: any) => {
  return database.logExecution(log)
})

ipcMain.handle('db-get-recent-executions', (_, limit?: number) => {
  return database.getRecentExecutions(limit)
})

// File system operations
ipcMain.handle('fs-get-music-folder-path', (_, folder?: string) => {
  return getMusicFolderPath(folder)
})

ipcMain.handle('fs-list-files-in-folder', async (_, folder: string) => {
  const folderPath = getMusicFolderPath(folder)
  try {
    const files = readdirSync(folderPath)
    const audioFiles = files.filter(file => {
      const filePath = join(folderPath, file)
      const stat = statSync(filePath)
      return stat.isFile() && /\.(mp3|wav|m4a|ogg|flac)$/i.test(file)
    }).map(file => {
      const filePath = join(folderPath, file)
      const stat = statSync(filePath)
      return {
        name: file,
        path: filePath,
        size: stat.size,
        modified: stat.mtime
      }
    })
    
    await loggingService.logFileOperation('list', folderPath, true, { filesCount: audioFiles.length, folder })
    return audioFiles
  } catch (error) {
    console.error('Error listing files:', error)
    return []
  }
})

// Função para validar se é um arquivo de áudio legítimo
const isValidAudioFile = (filePath: string, fileName: string): { valid: boolean; error?: string } => {
  try {
    const allowedExtensions = ['.mp3', '.wav', '.m4a', '.ogg', '.flac']
    const ext = fileName.toLowerCase().substring(fileName.lastIndexOf('.'))
    
    // Verificar extensão
    if (!allowedExtensions.includes(ext)) {
      return { valid: false, error: `Extensão não permitida: ${ext}` }
    }
    
    // Verificar tamanho do arquivo (muito pequeno pode ser suspeito)
    const stats = statSync(filePath)
    if (stats.size < 1024) { // Menos de 1KB é suspeito para áudio
      return { valid: false, error: `Arquivo muito pequeno (${stats.size} bytes) - pode não ser um arquivo de áudio válido` }
    }
    
    if (stats.size > 500 * 1024 * 1024) { // Maior que 500MB é suspeito
      return { valid: false, error: `Arquivo muito grande (${Math.round(stats.size / (1024 * 1024))}MB) - limite máximo: 500MB` }
    }
    
    // Verificar magic numbers do arquivo
    const buffer = Buffer.alloc(16)
    const fd = require('fs').openSync(filePath, 'r')
    try {
      require('fs').readSync(fd, buffer, 0, 16, 0)
    } finally {
      require('fs').closeSync(fd)
    }
    
    const magicNumbers: Record<string, number[][]> = {
      '.mp3': [[0x49, 0x44, 0x33], [0xFF, 0xFB], [0xFF, 0xF3], [0xFF, 0xF2]], // ID3, MP3 frames
      '.wav': [[0x52, 0x49, 0x46, 0x46]], // RIFF
      '.m4a': [[0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70]], // M4A signature
      '.ogg': [[0x4F, 0x67, 0x67, 0x53]], // OggS
      '.flac': [[0x66, 0x4C, 0x61, 0x43]] // fLaC
    }
    
    const expectedMagic = magicNumbers[ext]
    if (expectedMagic) {
      const isValidMagic = expectedMagic.some(magic => {
        if (buffer.length < magic.length) return false
        return magic.every((byte, index) => buffer[index] === byte)
      })
      
      if (!isValidMagic) {
        return { valid: false, error: `Arquivo não parece ser um ${ext.toUpperCase()} válido (magic number incorreto)` }
      }
    }
    
    return { valid: true }
  } catch (error) {
    return { valid: false, error: `Erro ao validar arquivo: ${error instanceof Error ? error.message : 'erro desconhecido'}` }
  }
}

// Função para sanitizar nome de arquivo
const sanitizeFileName = (fileName: string): string => {
  // Remove caracteres especiais e substitui por underscore
  const nameWithoutExt = fileName.replace(/\.[^/.]+$/, "")
  const extension = fileName.split('.').pop()
  const sanitized = nameWithoutExt
    .replace(/[^\w\s-]/g, '') // Remove caracteres especiais
    .replace(/\s+/g, '_') // Substitui espaços por underscore
    .toLowerCase() // Converte para minúsculas
    .substring(0, 50) // Limita a 50 caracteres
  
  return `${sanitized}.${extension}`
}

// Função para obter duração do áudio (simplificada)
const getAudioDuration = async (filePath: string): Promise<number> => {
  // Por enquanto retorna 0, mas pode ser implementado com bibliotecas como ffprobe
  // Para uma implementação completa, seria necessário instalar ffmpeg ou similar
  return 0
}

ipcMain.handle('fs-upload-music-files', async (_, folder: string) => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: 'Selecionar Arquivos de Música',
    properties: ['openFile', 'multiSelections'],
    filters: [
      {
        name: 'Arquivos de Áudio',
        extensions: ['mp3', 'wav', 'm4a', 'ogg', 'flac']
      }
    ]
  })

  if (result.canceled || result.filePaths.length === 0) {
    return { success: false, files: [] }
  }

  const folderPath = getMusicFolderPath(folder)
  const uploadedFiles = []

  for (const filePath of result.filePaths) {
    try {
      const originalFileName = filePath.split(/[\\/]/).pop()!
      
      // VALIDAÇÃO DE SEGURANÇA: Verificar se é um arquivo de áudio válido
      const validation = isValidAudioFile(filePath, originalFileName)
      if (!validation.valid) {
        console.warn(`Arquivo rejeitado: ${originalFileName} - ${validation.error}`)
        continue // Pula este arquivo
      }
      
      const sanitizedFileName = sanitizeFileName(originalFileName)
      const destinationPath = join(folderPath, sanitizedFileName)
      
      // Verifica se já existe um arquivo com o mesmo nome
      let finalFileName = sanitizedFileName
      let counter = 1
      let finalDestinationPath = destinationPath
      
      while (existsSync(finalDestinationPath)) {
        const nameWithoutExt = sanitizedFileName.replace(/\.[^/.]+$/, "")
        const extension = sanitizedFileName.split('.').pop()
        finalFileName = `${nameWithoutExt}_${counter}.${extension}`
        finalDestinationPath = join(folderPath, finalFileName)
        counter++
      }
      
      // Copia o arquivo para a pasta de destino
      copyFileSync(filePath, finalDestinationPath)
      
      // Obtém metadados do arquivo
      const stats = statSync(finalDestinationPath)
      const duration = await getAudioDuration(finalDestinationPath)
      
      uploadedFiles.push({
        originalPath: filePath,
        destinationPath: finalDestinationPath,
        fileName: finalFileName,
        originalFileName,
        size: stats.size,
        duration,
        processed: true
      })
      
      console.log(`Uploaded and processed: ${originalFileName} -> ${finalFileName}`)
    } catch (error) {
      console.error(`Error processing file ${filePath}:`, error)
    }
  }

  return { success: true, files: uploadedFiles }
})

ipcMain.handle('fs-delete-music-file', (_, folder: string, fileName: string) => {
  try {
    const folderPath = getMusicFolderPath(folder)
    const filePath = join(folderPath, fileName)
    
    if (existsSync(filePath)) {
      unlinkSync(filePath)
      return { success: true }
    } else {
      return { success: false, error: 'File not found' }
    }
  } catch (error) {
    console.error('Error deleting file:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
})

ipcMain.handle('fs-get-all-music-folders', () => {
  try {
    const musicPath = getMusicFolderPath()
    const folders: Record<string, string> = {}
    
    // Add default folders first
    const defaultFolders = ['sinal', 'oracao', 'hinos', 'entrada', 'especiais', 'emergencia']
    const defaultLabels = ['Sinal Principal', 'Oração', 'Hinos', 'Entrada', 'Especiais', 'Emergência']
    
    defaultFolders.forEach((folder, index) => {
      folders[folder] = defaultLabels[index]
    })
    
    // Add custom folders
    if (existsSync(musicPath)) {
      const items = readdirSync(musicPath)
      items.forEach(item => {
        const itemPath = join(musicPath, item)
        const stat = statSync(itemPath)
        if (stat.isDirectory() && !defaultFolders.includes(item)) {
          // Try to get display name from database settings
          const displayName = database.getSetting(`folder_display_${item}`)
          folders[item] = displayName || (item.charAt(0).toUpperCase() + item.slice(1))
        }
      })
    }
    
    return folders
  } catch (error) {
    console.error('Error getting music folders:', error)
    return { sinal: 'Sinal Principal', oracao: 'Oração', hinos: 'Hinos', entrada: 'Entrada', especiais: 'Especiais' }
  }
})

ipcMain.handle('fs-create-music-folder', (_, folderName: string, displayName?: string) => {
  try {
    // Sanitize folder name (remove .toLowerCase() to maintain case sensitivity)
    const sanitizedName = folderName.replace(/[^a-zA-Z0-9_-]/g, '_')
    
    if (!sanitizedName) {
      return { success: false, error: 'Nome de pasta inválido' }
    }
    
    // Get folder path without creating it automatically
    const musicPath = getMusicFolderPath() // Get base music path only
    const folderPath = join(musicPath, sanitizedName)
    
    // Check if folder exists BEFORE creating it
    if (existsSync(folderPath)) {
      return { success: false, error: 'Pasta já existe' }
    }
    
    // Create folder only after validation
    mkdirSync(folderPath, { recursive: true })
    
    // Store display name in database settings if provided
    if (displayName && displayName.trim()) {
      database.setSetting(`folder_display_${sanitizedName}`, displayName.trim())
    }
    
    return { success: true, folderName: sanitizedName, displayName: displayName || sanitizedName }
  } catch (error) {
    console.error('Error creating folder:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
})

ipcMain.handle('fs-delete-music-folder', (_, folderName: string) => {
  try {
    // Don't allow deletion of default folders
    const defaultFolders = ['sinal', 'oracao', 'hinos', 'entrada', 'especiais', 'emergencia']
    if (defaultFolders.includes(folderName)) {
      return { success: false, error: 'Não é possível excluir pastas padrão' }
    }
    
    const folderPath = getMusicFolderPath(folderName)
    
    if (!existsSync(folderPath)) {
      return { success: false, error: 'Pasta não encontrada' }
    }
    
    // Check if folder has songs
    const songs = database.getSongsByFolder(folderName)
    if (songs.length > 0) {
      return { success: false, error: 'Não é possível excluir pasta que contém músicas' }
    }
    
    // Remove folder and its display name setting
    fs.rmSync(folderPath, { recursive: true, force: true })
    database.deleteFolderDisplaySetting(folderName)
    
    return { success: true }
  } catch (error) {
    console.error('Error deleting folder:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
})

ipcMain.handle('fs-rename-music-folder', (_, oldName: string, newName: string, displayName?: string) => {
  try {
    // Don't allow renaming of default folders
    const defaultFolders = ['sinal', 'oracao', 'hinos', 'entrada', 'especiais']
    if (defaultFolders.includes(oldName)) {
      return { success: false, error: 'Não é possível renomear pastas padrão' }
    }
    
    // Sanitize new name
    const sanitizedNewName = newName.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase()
    
    if (!sanitizedNewName) {
      return { success: false, error: 'Nome de pasta inválido' }
    }
    
    const oldPath = getMusicFolderPath(oldName)
    const newPath = getMusicFolderPath(sanitizedNewName)
    
    if (!existsSync(oldPath)) {
      return { success: false, error: 'Pasta original não encontrada' }
    }
    
    if (existsSync(newPath) && oldPath !== newPath) {
      return { success: false, error: 'Já existe uma pasta com esse nome' }
    }
    
    // Only rename if paths are different
    if (oldPath !== newPath) {
      fs.renameSync(oldPath, newPath)
      
      // Update database - change folder name in songs table
      database.updateSongsFolderName(oldName, sanitizedNewName)
    }
    
    // Update display name setting
    database.deleteFolderDisplaySetting(oldName)
    if (displayName && displayName !== sanitizedNewName) {
      database.setSetting(`folder_display_${sanitizedNewName}`, displayName)
    }
    
    return { success: true, oldName, newName: sanitizedNewName, displayName: displayName || sanitizedNewName }
  } catch (error) {
    console.error('Error renaming folder:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
})

// Audio operations
ipcMain.handle('audio-play-song', async (_, song: any) => {
  return await audioService.playSong(song)
})

ipcMain.handle('audio-play-from-folder', async (_, folder: string) => {
  return await audioService.playFromFolder(folder as any)
})

ipcMain.handle('audio-pause', () => {
  return audioService.pause()
})

ipcMain.handle('audio-resume', () => {
  return audioService.resume()
})

ipcMain.handle('audio-stop', () => {
  return audioService.stop()
})

ipcMain.handle('audio-stop-scheduled', () => {
  return audioService.stopScheduled()
})

ipcMain.handle('audio-set-volume', (_, volume: number) => {
  return audioService.setVolume(volume)
})

ipcMain.handle('audio-get-state', () => {
  return audioService.getState()
})

ipcMain.handle('audio-get-current-song', () => {
  return audioService.getCurrentSong()
})

ipcMain.handle('audio-play-next', async (_, folder: string) => {
  return await audioService.playNext(folder as any)
})

ipcMain.handle('audio-play-previous', async (_, folder: string) => {
  return await audioService.playPrevious(folder as any)
})

ipcMain.handle('audio-seek', (_, position: number) => {
  return audioService.seek(position)
})

ipcMain.handle('audio-update-position', (_, position: number, duration: number) => {
  audioService.updatePosition(position, duration)
  return true
})

ipcMain.handle('audio-resume-last-song', async () => {
  return await audioService.resumeLastSong()
})

ipcMain.handle('audio-has-resume-available', () => {
  return audioService.hasResumeAvailable()
})

ipcMain.handle('audio-on-song-ended', async () => {
  return await audioService.onSongEnded()
})

// Scheduler operations
ipcMain.handle('scheduler-get-next-schedule', () => {
  return schedulerService.getNextSchedule()
})

ipcMain.handle('scheduler-toggle-schedule', (_, scheduleId: string, isActive: boolean) => {
  return schedulerService.toggleSchedule(scheduleId, isActive)
})

ipcMain.handle('scheduler-get-schedule-count', () => {
  return schedulerService.getScheduleCount()
})

ipcMain.handle('scheduler-set-auto-start', (_, enabled: boolean) => {
  schedulerService.setAutoStartEnabled(enabled)
  return { success: true }
})

ipcMain.handle('scheduler-force-reload-schedules', async () => {
  await schedulerService.forceReloadSchedules()
  return { success: true }
})

// Backup operations
ipcMain.handle('backup-create', async () => {
  await loggingService.info('Manual backup initiated', 'BACKUP_SERVICE')
  const result = await backupService.createBackup()
  if (result.success) {
    await loggingService.info('Manual backup created successfully', 'BACKUP_SERVICE', { filePath: result.filePath })
    
    // Try to upload to cloud if available
    try {
      if (await cloudBackupService.isServiceAvailable()) {
        await loggingService.info('Uploading manual backup to cloud', 'CLOUD_BACKUP')
        
        // Progress callback for cloud upload
        const progressCallback = (progress: number) => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('cloud-backup-upload-progress', {
              progress,
              fileName: 'Manual Backup'
            })
          }
        }

        const cloudResult = await cloudBackupService.uploadBackup(result.filePath!, 'Manual Backup', progressCallback)
        if (cloudResult.success) {
          await loggingService.info('Manual backup uploaded to cloud successfully', 'CLOUD_BACKUP', { 
            backupId: cloudResult.backupId,
            fileName: cloudResult.fileName 
          })
        } else {
          await loggingService.error('Failed to upload manual backup to cloud', 'CLOUD_BACKUP', { error: cloudResult.error })
        }
      }
    } catch (cloudError) {
      await loggingService.error('Error attempting cloud backup upload', 'CLOUD_BACKUP', { error: cloudError })
    }
  } else {
    await loggingService.error('Manual backup failed', 'BACKUP_SERVICE', { error: result.error })
  }
  return result
})

ipcMain.handle('backup-create-auto', async () => {
  await loggingService.info('Auto backup initiated', 'BACKUP_SERVICE')
  const result = await backupService.createAutoBackup()
  if (result.success) {
    await loggingService.info('Auto backup created successfully', 'BACKUP_SERVICE', { filePath: result.filePath })
    
    // Try to upload to cloud if available
    try {
      if (await cloudBackupService.isServiceAvailable()) {
        await loggingService.info('Uploading auto backup to cloud', 'CLOUD_BACKUP')
        
        // Progress callback for cloud upload (auto backups run in background, less verbose)
        const progressCallback = (progress: number) => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('cloud-backup-upload-progress', {
              progress,
              fileName: 'Auto Backup',
              isBackground: true
            })
          }
        }

        const cloudResult = await cloudBackupService.uploadBackup(result.filePath!, 'Auto Backup', progressCallback)
        if (cloudResult.success) {
          await loggingService.info('Auto backup uploaded to cloud successfully', 'CLOUD_BACKUP', { 
            backupId: cloudResult.backupId,
            fileName: cloudResult.fileName 
          })
        } else {
          await loggingService.error('Failed to upload auto backup to cloud', 'CLOUD_BACKUP', { error: cloudResult.error })
        }
      }
    } catch (cloudError) {
      await loggingService.error('Error attempting cloud backup upload', 'CLOUD_BACKUP', { error: cloudError })
    }
  } else {
    await loggingService.error('Auto backup failed', 'BACKUP_SERVICE', { error: result.error })
  }
  return result
})

ipcMain.handle('backup-select-file', async () => {
  return await backupService.selectBackupFile()
})

ipcMain.handle('backup-restore', async () => {
  await loggingService.info('Backup restore initiated', 'BACKUP_SERVICE')
  const result = await backupService.restoreBackup()
  if (result.success) {
    await loggingService.info('Backup restored successfully', 'BACKUP_SERVICE')
  } else {
    await loggingService.error('Backup restore failed', 'BACKUP_SERVICE', { error: result.error })
  }
  return result
})

ipcMain.handle('backup-restore-from-file', async (_, filePath: string) => {
  await loggingService.info('Backup restore from file initiated', 'BACKUP_SERVICE', { filePath })
  const result = await backupService.restoreFromFile(filePath)
  if (result.success) {
    await loggingService.info('Backup restored from file successfully', 'BACKUP_SERVICE', { filePath })
  } else {
    await loggingService.error('Backup restore from file failed', 'BACKUP_SERVICE', { error: result.error, filePath })
  }
  return result
})

ipcMain.handle('backup-restore-with-restart', async (_, filePath?: string) => {
  await loggingService.info('Backup restore with restart initiated', 'BACKUP_SERVICE', { filePath })
  return await backupService.restoreBackupWithRestart(filePath)
})

ipcMain.handle('backup-restore-with-progress', async (_, filePath: string) => {
  return await backupService.restoreFromFileWithProgress(filePath)
})

ipcMain.handle('backup-validate', async (_, filePath: string) => {
  return await backupService.validateBackup(filePath)
})

ipcMain.handle('backup-get-list', async () => {
  return await backupService.getBackupList()
})

ipcMain.handle('backup-cleanup-old', async () => {
  await backupService.cleanupOldBackups()
  return { success: true }
})

ipcMain.handle('backup-delete', async (_, filePath: string) => {
  return await backupService.deleteBackup(filePath)
})

ipcMain.handle('backup-export', async (_, fileName: string) => {
  return await backupService.exportBackup(fileName)
})


ipcMain.handle('backup-start-auto', () => {
  backupService.startAutoBackup()
  return { success: true }
})

ipcMain.handle('backup-stop-auto', () => {
  backupService.stopAutoBackup()
  return { success: true }
})

// Update operations
ipcMain.handle('update-check-for-updates', async () => {
  if (!updateService) {
    return { success: false, error: 'Update service not initialized' }
  }
  return await updateService.checkForUpdates()
})

ipcMain.handle('update-download-update', async () => {
  if (!updateService) {
    return { success: false, error: 'Update service not initialized' }
  }
  return await updateService.downloadUpdate()
})

ipcMain.handle('update-quit-and-install', () => {
  if (!updateService) {
    return { success: false, error: 'Update service not initialized' }
  }
  updateService.quitAndInstall()
  return { success: true }
})

ipcMain.handle('update-get-status', () => {
  if (!updateService) {
    return { success: false, error: 'Update service not initialized' }
  }
  return updateService.getUpdateStatus()
})

// Time Service operations
ipcMain.handle('time-get-current', () => {
  return timeService.getCurrentTime().toISOString()
})

ipcMain.handle('time-get-sync-status', () => {
  return timeService.getSyncStatus()
})

ipcMain.handle('time-force-sync', async () => {
  const success = await timeService.forceSyncTime()
  return { success }
})

ipcMain.handle('time-get-difference', () => {
  return timeService.getTimeDifference()
})

// Logging operations
ipcMain.handle('logging-get-log-files', async () => {
  return await loggingService.getLogFiles()
})

ipcMain.handle('logging-read-log-file', async (_, filename?: string) => {
  return await loggingService.readLogFile(filename)
})

ipcMain.handle('logging-get-recent-logs', async (_, lines?: number) => {
  return await loggingService.getRecentLogs(lines)
})

ipcMain.handle('logging-clear-all-logs', async () => {
  return await loggingService.clearAllLogs()
})

ipcMain.handle('logging-export-logs', async (_, outputPath: string) => {
  return await loggingService.exportLogs(outputPath)
})

ipcMain.handle('logging-get-config', () => {
  return loggingService.getConfig()
})

ipcMain.handle('logging-update-config', (_, config: any) => {
  loggingService.updateConfig(config)
  return { success: true }
})

// Cloud Backup operations (via SaaS)
ipcMain.handle('cloud-backup-test-connection', async () => {
  try {
    const success = await cloudBackupService.testConnection()
    return { success }
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
})

ipcMain.handle('cloud-backup-upload', async (event, filePath: string, customName?: string) => {
  try {
    // Progress callback to send updates to renderer
    const progressCallback = (progress: number) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('cloud-backup-upload-progress', {
          progress,
          fileName: customName || require('path').basename(filePath)
        })
      }
    }

    return await cloudBackupService.uploadBackup(filePath, customName, progressCallback)
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error',
      uploadedAt: new Date().toISOString()
    }
  }
})

ipcMain.handle('cloud-backup-list', async () => {
  try {
    console.log('🔍 IPC: Listando backups da nuvem...')
    const result = await cloudBackupService.listBackups()
    console.log('📦 IPC: Resultado da listagem:', JSON.stringify(result, null, 2))
    return { success: true, ...result }
  } catch (error) {
    console.error('❌ IPC: Erro ao listar backups:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Erro desconhecido', backups: [] }
  }
})

ipcMain.handle('cloud-backup-download', async (_, backupId: string, destinationPath: string) => {
  try {
    console.log('🔍 IPC: Baixando backup da nuvem:', backupId, '→', destinationPath)
    const success = await cloudBackupService.downloadBackup(backupId, destinationPath)
    console.log('✅ IPC: Download concluído com sucesso:', success)
    return { success }
  } catch (error) {
    console.error('❌ IPC: Erro no download do backup:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return { 
      success: false, 
      error: errorMessage
    }
  }
})

ipcMain.handle('cloud-backup-download-direct', async (_, downloadUrl: string, destinationPath: string) => {
  try {
    console.log('🔍 IPC: Download direto do backup:', downloadUrl, '→', destinationPath)
    const success = await cloudBackupService.downloadBackupDirect(downloadUrl, destinationPath)
    console.log('✅ IPC: Download direto concluído com sucesso:', success)
    return { success }
  } catch (error) {
    console.error('❌ IPC: Erro no download direto:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return { 
      success: false, 
      error: errorMessage
    }
  }
})

ipcMain.handle('cloud-backup-download-temp', async (_, backupId: string) => {
  try {
    console.log('🔍 IPC: Download temporário para restauração:', backupId)
    const result = await cloudBackupService.downloadBackupToTemp(backupId)
    console.log('✅ IPC: Download temporário resultado:', result)
    return result
  } catch (error) {
    console.error('❌ IPC: Erro no download temporário:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return { 
      success: false, 
      error: errorMessage
    }
  }
})

ipcMain.handle('cloud-backup-delete', async (_, backupId: string) => {
  try {
    const success = await cloudBackupService.deleteBackup(backupId)
    return { success }
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
})

ipcMain.handle('cloud-backup-storage-info', async () => {
  try {
    return await cloudBackupService.getStorageInfo()
  } catch (error) {
    return { used: 0, limit: 0, backupCount: 0 }
  }
})

ipcMain.handle('cloud-backup-is-available', async () => {
  return await cloudBackupService.isServiceAvailable()
})

ipcMain.handle('cloud-backup-test', async () => {
  try {
    // Check if service is available
    const isAvailable = await cloudBackupService.isServiceAvailable()
    if (!isAvailable) {
      return {
        success: false,
        error: 'Cloud backup service not available - requires active license'
      }
    }

    // Create a temporary backup for testing
    await loggingService.info('Creating test backup for cloud upload', 'CLOUD_BACKUP')
    const localResult = await backupService.createBackup()
    
    if (!localResult.success || !localResult.filePath) {
      return {
        success: false,
        error: 'Failed to create local backup for testing'
      }
    }

    // Upload to cloud with progress tracking
    await loggingService.info('Uploading test backup to cloud', 'CLOUD_BACKUP')
    
    // Progress callback for test backup
    const progressCallback = (progress: number) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('cloud-backup-upload-progress', {
          progress,
          fileName: 'Test Backup',
          isTest: true
        })
      }
    }

    const cloudResult = await cloudBackupService.uploadBackup(localResult.filePath, 'Test Backup', progressCallback)
    
    if (cloudResult.success) {
      await loggingService.info('Test backup uploaded to cloud successfully', 'CLOUD_BACKUP', { 
        backupId: cloudResult.backupId,
        fileName: cloudResult.fileName,
        fileSize: cloudResult.fileSize
      })
    } else {
      await loggingService.error('Test backup upload failed', 'CLOUD_BACKUP', { error: cloudResult.error })
    }

    return {
      success: cloudResult.success,
      error: cloudResult.error,
      backupId: cloudResult.backupId,
      fileName: cloudResult.fileName,
      fileSize: cloudResult.fileSize,
      uploadedAt: cloudResult.uploadedAt
    }
  } catch (error) {
    await loggingService.error('Error during cloud backup test', 'CLOUD_BACKUP', { error })
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
})


// License operations
ipcMain.handle('license-get-status', () => {
  return licenseService.getStatus()
})

ipcMain.handle('license-start-trial', async () => {
  return await licenseService.startTrial()
})

ipcMain.handle('license-open-activation-flow', async () => {
  try {
    await licenseService.openActivationFlow()
    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
})

ipcMain.handle('license-activate', async (_, activationToken: string) => {
  try {
    const result = await licenseService.activateLicense(activationToken)
    
    // License activated successfully - cloud backup service will be automatically available
    
    return result
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
})

ipcMain.handle('license-validate', async () => {
  try {
    const isValid = await licenseService.validateLicense()
    return { success: true, isValid }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
})

ipcMain.handle('license-force-validation', async () => {
  try {
    const result = await licenseService.forceValidation()
    return result
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
})

ipcMain.handle('license-deactivate', async () => {
  try {
    await licenseService.deactivateLicense()
    
    // License deactivated - cloud backup service will be automatically disabled
    
    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
})

ipcMain.handle('license-get-device-id', () => {
  return licenseService.getDeviceId()
})


// Additional SaaS integration handlers
ipcMain.handle('license-get-info', () => {
  return licenseService.getLicenseInfo()
})

ipcMain.handle('license-get-user-account', () => {
  return licenseService.getUserAccount()
})

ipcMain.handle('license-open-saas-dashboard', async () => {
  try {
    await licenseService.openSaaSDashboard()
    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
})

ipcMain.handle('license-open-support-ticket', async (_, subject?: string, category?: string) => {
  try {
    await licenseService.openSupportTicket(subject, category)
    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
})

// License synchronization handlers
ipcMain.handle('license-sync-with-remote', async () => {
  try {
    const result = await licenseService.syncWithRemote()
    return result
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
})

ipcMain.handle('license-check-remote-status', async () => {
  try {
    const result = await licenseService.checkRemoteLicenseStatus()
    return result
  } catch (error) {
    return {
      hasUpdates: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
})

// Handle license activation from protocol
ipcMain.handle('license-activate-from-protocol', async (_, activationToken: string) => {
  try {
    const result = await licenseService.activateLicense(activationToken)
    
    if (result.success) {
      // Force immediate sync after activation
      await licenseService.syncWithRemote()
    }
    
    return result
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
})

// Handle license activation with credentials (new integrated flow)
ipcMain.handle('license-activate-with-credentials', async (_, credentials: {
  email: string;
  password: string;
  licenseKey?: string;
  deviceId?: string;
}) => {
  try {
    const result = await licenseService.activateLicenseWithCredentials(credentials)
    
    if (result.success) {
      // Force immediate sync after activation
      await licenseService.syncWithRemote()
    }
    
    return result
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
})

// Handle fetch requests from renderer (for SaaS API calls)
ipcMain.handle('fetch', async (_, url: string, options: any) => {
  try {
    const fetch = require('node-fetch')
    const response = await fetch(url, options)
    
    let data = null
    const contentType = response.headers.get('content-type') || ''
    
    if (contentType.includes('application/json')) {
      try {
        data = await response.json()
      } catch (jsonError) {
        console.warn('Failed to parse JSON response:', jsonError)
        data = await response.text()
      }
    } else {
      // For non-JSON responses (HTML, text, etc.)
      data = await response.text()
    }
    
    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      data: data,
      headers: Object.fromEntries(response.headers.entries())
    }
  } catch (error) {
    console.error('Fetch error:', error)
    throw error
  }
})

// Handle getting SaaS API URL
ipcMain.handle('license-get-saas-api-url', async () => {
  try {
    return licenseService.getSaasApiUrl()
  } catch (error) {
    return ''
  }
})

// Settings operations
ipcMain.handle('settings-is-first-run', async () => {
  try {
    const isFirstRun = database.getSetting('app_initialized')
    return !isFirstRun || isFirstRun !== '1'
  } catch (error) {
    return true
  }
})

ipcMain.handle('settings-mark-initialized', async () => {
  try {
    database.setSetting('app_initialized', '1')
    return true
  } catch (error) {
    console.error('Error marking app as initialized:', error)
    return false
  }
})