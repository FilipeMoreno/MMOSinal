import React from 'react'
import { Clock, Bell, Activity, Music, Calendar, AlertTriangle, AlertCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card'
import { Button } from './components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs'
import { MusicManager } from './components/MusicManager'
import { AudioPlayer } from './components/AudioPlayer'
import { ScheduleManager } from './components/ScheduleManager'
import { UpdateDialog } from './components/UpdateDialog'
import { HinoNacionalDialog } from './components/HinoNacionalDialog'
import { HinoColegioDialog } from './components/HinoColegioDialog'
import { FundoOracaoDialog } from './components/FundoOracaoDialog'
import { SinalManualDialog } from './components/SinalManualDialog'
import { DynamicShortcutDialog } from './components/DynamicShortcutDialog'
import { EditShortcutDialog } from './components/EditShortcutDialog'
import { AudioPopup } from './components/AudioPopup'
import { ShortcutButtons } from './components/ShortcutButtons'
import { EmergencyMode } from './components/EmergencyMode'
import { EmergencyButton } from './components/EmergencyButton'
import { EmergencyStateProvider, useEmergencyState } from './hooks/useEmergencyState'
import { useRendererAudio } from './hooks/useRendererAudio'
import { ConfirmDialogProvider } from './hooks/useConfirmDialog'
import { useSyncedTime } from './hooks/useSyncedTime'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { useWindowTitle } from './hooks/useWindowTitle'
import { Toaster } from './components/ui/toaster'
import SettingsPage from './pages/SettingsPage'
import BackupPage from './pages/BackupPage'
import ShortcutConfigPage from './pages/ShortcutConfigPage'
import AboutPage from './pages/AboutPage'
import SetupPage from './pages/SetupPage'
import WelcomePage from './pages/WelcomePage'
import LicenseDetailsPage from './pages/LicenseDetailsPage'
import SupportPage from './pages/SupportPage'
import { LicenseActivationDialog } from './components/LicenseActivationDialog'
import { LicenseStatus } from '../shared/types'
import { Badge } from './components/ui/badge'

function AppContent() {
  // Initialize renderer-side audio handler (now using Web Audio API)
  useRendererAudio()
  
  // Emergency state hook
  const { emergencyState, activateEmergency, deactivateEmergency } = useEmergencyState()
  
  // Use synced time instead of system time
  const { currentTime, syncStatus, timeDifference, forceSync } = useSyncedTime()
  
  // Initialize keyboard shortcuts
  const { shortcuts, isEnabled: shortcutsEnabled, setIsEnabled: setShortcutsEnabled, loadShortcuts } = useKeyboardShortcuts()
  
  // Initialize window title status LED
  useWindowTitle()
  
  const [theme, setTheme] = React.useState<'light' | 'dark'>('light')
  const [activeTab, setActiveTab] = React.useState('dashboard')
  const [currentPage, setCurrentPage] = React.useState<'main' | 'settings' | 'backup' | 'shortcuts' | 'about' | 'license-details' | 'support'>('main')
  const [nextSignal, setNextSignal] = React.useState<{
    schedule: any
    timeUntil: string
    countdown: number
  } | null>(null)
  const [currentPlayback, setCurrentPlayback] = React.useState<{
    isPlaying: boolean
    songTitle?: string
    type?: 'schedule' | 'manual' | 'hymn'
    startTime?: Date
  } | null>(null)
  // Audio dialog states
  const [dialogStates, setDialogStates] = React.useState({
    hinoNacional: false,
    hinoColegio: false,
    fundoOracao: false,
    sinalManual: false,
    dynamicShortcut: false,
    editShortcut: false
  })
  
  // Current shortcut for dynamic dialog
  const [currentShortcut, setCurrentShortcut] = React.useState<any>(null)
  
  // Current shortcut for editing
  const [editingShortcut, setEditingShortcut] = React.useState<any>(null)
  
  // Audio popup state
  const [audioPopup, setAudioPopup] = React.useState<{
    show: boolean
    title: string
    type: 'hino-nacional' | 'hino-colegio' | 'fundo-oracao' | 'sinal-manual' | 'emergency' | null
  }>({
    show: false,
    title: '',
    type: null
  })
  

  const [updateDialogState, setUpdateDialogState] = React.useState<{
    show: boolean;
    type: 'downloaded' | 'checking' | 'available' | 'downloading' | 'restarting' | 'no-update' | 'releaseNotes' | null;
    title?: string;
    message?: string;
    detail?: string;
    version?: string;
    releaseNotes?: string;
    progress?: number;
  }>({
    show: false,
    type: null,
  })

  const [needsSetup, setNeedsSetup] = React.useState<boolean | null>(null) // null = checking, true/false = determined
  const [isLicensed, setIsLicensed] = React.useState<boolean>(false)
  const [licenseStatus, setLicenseStatus] = React.useState<LicenseStatus | null>(null)
  const [showLicenseDialog, setShowLicenseDialog] = React.useState(false)
  const [licenseError, setLicenseError] = React.useState<string>('')

  // Check for first run and license status
  React.useEffect(() => {
    const checkAppStatus = async () => {
      if (!window.electronAPI?.settings || !window.electronAPI?.license) return
      try {
        const isFirstRun = await window.electronAPI.settings.isFirstRun()
        setNeedsSetup(isFirstRun)

        if (!isFirstRun) {
          const status = await window.electronAPI.license.getStatus()
          setLicenseStatus(status)
          setIsLicensed(status.licensed)
          
          // Show license dialog if not licensed and no active trial
          if (!status.licensed && !status.isTrialActive && status.needsActivation) {
            setShowLicenseDialog(true)
          }
        }
      } catch (error) {
        console.error('Error checking app status:', error)
        setNeedsSetup(false) // Fallback to main app on error
      }
    }
    checkAppStatus()
  }, [])

  // Monitor license status periodically
  React.useEffect(() => {
    if (needsSetup) return

    const checkLicenseStatus = async () => {
      try {
        if (window.electronAPI?.license) {
          const status = await window.electronAPI.license.getStatus()
          
          // Only update if status changed
          if (JSON.stringify(status) !== JSON.stringify(licenseStatus)) {
            setLicenseStatus(status)
            setIsLicensed(status.licensed)
            
            // Show dialog if license expired or trial ended
            if (!status.licensed && !status.isTrialActive && !showLicenseDialog) {
              setShowLicenseDialog(true)
            }
          }
        }
      } catch (error) {
        console.warn('Error checking license status:', error)
      }
    }

    // Check every 5 minutes
    const interval = setInterval(checkLicenseStatus, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [needsSetup, licenseStatus, showLicenseDialog])

  // Listen for license activation from protocol
  React.useEffect(() => {
    if (!window.electronAPI?.license) return

    const handleActivationRequest = async (data: { activationToken: string }) => {
      try {
        console.log('🔑 Processing license activation from protocol...')
        const result = await window.electronAPI.license.activateFromProtocol(data.activationToken)
        
        if (result.success) {
          // Update local state
          const newStatus = await window.electronAPI.license.getStatus()
          setLicenseStatus(newStatus)
          setIsLicensed(newStatus.licensed)
          setShowLicenseDialog(false)
          
          // Show success message
          setNotificationState({
            show: true,
            type: 'info',
            title: 'Licença Ativada',
            detail: 'Sua licença foi ativada com sucesso!'
          })
        } else {
          setLicenseError(result.error || 'Erro na ativação da licença')
        }
      } catch (error) {
        console.error('Error activating license from protocol:', error)
        setLicenseError('Erro ao processar ativação da licença')
      }
    }

    const handleLicenseUpdate = (status: any) => {
      console.log('📋 License updated from SaaS sync')
      setLicenseStatus(status)
      setIsLicensed(status.licensed)
      
      // Show notification about license update
      setNotificationState({
        show: true,
        type: 'info',
        title: 'Licença Atualizada',
        detail: 'Sua licença foi sincronizada com o painel SaaS'
      })
    }

    // Register event listeners
    const cleanupActivation = window.electronAPI.license.onActivationRequested(handleActivationRequest)
    const cleanupUpdate = window.electronAPI.license.onLicenseUpdated(handleLicenseUpdate)

    return () => {
      cleanupActivation?.()
      cleanupUpdate?.()
    }
  }, [])

  // Atualiza informações do próximo sinal
  React.useEffect(() => {
    if (needsSetup) return;
    const updateNextSignal = async () => {
      if (!window.electronAPI?.scheduler) return

      try {
        const next = await window.electronAPI.scheduler.getNextSchedule()
        setNextSignal(next)
      } catch (error) {
        console.error('Error getting next schedule:', error)
      }
    }

    // Atualiza inicialmente
    updateNextSignal()
    
    // Define intervalo baseado no tempo restante - sempre atualiza a cada segundo se há próximo sinal
    const interval = setInterval(() => {
      updateNextSignal()
    }, nextSignal ? 1000 : 30000) // 1s se há próximo sinal, senão 30s
    
    return () => clearInterval(interval)
  }, [needsSetup, nextSignal ? true : false]) // Simplifica a dependência para evitar loops

  // Monitor audio playback status
  React.useEffect(() => {
    if (needsSetup) return;
    const updatePlaybackStatus = async () => {
      if (!window.electronAPI?.audio) return

      try {
        const state = await window.electronAPI.audio.getState()
        const song = await window.electronAPI.audio.getCurrentSong()
        
        if (state.isPlaying && song) {
          // Usa o tipo de execução do estado ou mantém o anterior
          const executionType = state.executionType === 'scheduled' ? 'schedule' : 'manual'
          setCurrentPlayback(prev => ({
            isPlaying: true,
            songTitle: song.title,
            type: executionType,
            startTime: prev?.startTime || new Date()
          }))
        } else if (!state.isPlaying && !state.isPaused) {
          setCurrentPlayback(null)
        }
      } catch (error) {
        console.error('Error updating playback status:', error)
      }
    }

    updatePlaybackStatus()
    const interval = setInterval(updatePlaybackStatus, 2000)
    
    return () => clearInterval(interval)
  }, [needsSetup])

  // Listen for schedule events
  React.useEffect(() => {
    if (needsSetup || !window.electronAPI?.schedule) return

    const removeScheduleStarted = window.electronAPI.schedule.onScheduleStarted((data: any) => {
      console.log('Schedule started:', data)
      setCurrentPlayback({
        isPlaying: true,
        songTitle: `${data.time} - ${data.folder.charAt(0).toUpperCase() + data.folder.slice(1)}`,
        type: 'schedule',
        startTime: new Date()
      })
    })

    const removeScheduleEnded = window.electronAPI.schedule.onScheduleEnded((data: any) => {
      console.log('Schedule ended:', data)
      setCurrentPlayback(null)
    })

    return () => {
      removeScheduleStarted()
      removeScheduleEnded()
    }
  }, [needsSetup])

  // Initialize theme from settings
  React.useEffect(() => {
    const loadTheme = async () => {
      if (!window.electronAPI?.database) return
      
      try {
        const savedTheme = await window.electronAPI.database.getSetting('theme')
        if (savedTheme === 'dark' || savedTheme === 'light') {
          setTheme(savedTheme)
          document.documentElement.classList.toggle('dark', savedTheme === 'dark')
        }
      } catch (error) {
        console.error('Error loading theme:', error)
      }
    }
    
    loadTheme()
  }, [])

  // Handle menu navigation from main process
  React.useEffect(() => {
    if (window.electronAPI?.navigation?.onNavigate) {
      const removeNavigationListener = window.electronAPI.navigation.onNavigate((destination: string) => {
        if (destination === 'settings') {
          setCurrentPage('settings')
        } else if (destination === 'backup') {
          setCurrentPage('backup')
        } else if (destination === 'shortcuts') {
          setCurrentPage('shortcuts')
        } else if (destination === 'about') {
          setCurrentPage('about')
        } else if (destination === 'license-details') {
          setCurrentPage('license-details')
        } else if (destination === 'support') {
          setCurrentPage('support')
        } else if (destination === 'main') {
          setCurrentPage('main')
        } else {
          // Handle tab navigation within main page
          setCurrentPage('main')
          setActiveTab(destination)
        }
      })

      const removeCurrentVersionNotesListener = window.electronAPI.navigation?.onShowCurrentVersionNotes?.((data: { version: string }) => {
        handleShowCurrentVersionNotes(data.version)
      })

      return () => {
        removeNavigationListener()
        removeCurrentVersionNotesListener?.()
      }
    }
  }, [])

  // Handle update dialog events
  React.useEffect(() => {
    if (!window.electronAPI) return

    const handleShowRestartDialog = (data: { title: string; message: string; detail: string }) => {
      setUpdateDialogState({
        show: true,
        type: 'downloaded',
        title: data.title,
        message: data.message,
        detail: data.detail
      })
    }

    const handleUpdateChecking = () => {
      setUpdateDialogState({
        show: true,
        type: 'checking',
      })
    }

    const handleUpdateAvailable = (info: any) => {
      setUpdateDialogState(prev => ({ ...prev, show: false, type: null }));
      // Don't show manual check results here - SettingsPage handles it
    };

    const handleUpdateNotAvailable = (info: any) => {
      setUpdateDialogState(prev => ({ ...prev, show: false, type: null }));
      // Don't show manual check results here - SettingsPage handles it
    };

    const handleUpdateError = (error: any) => {
      setUpdateDialogState(prev => ({ ...prev, show: false, type: null }));
      // Don't show manual check results here - SettingsPage handles it
    };

    const handleAutoUpdateAvailable = (data: { version: string; releaseDate?: string; releaseName?: string; releaseNotes?: string }) => {
      // Show dialog for automatic update check results
      setUpdateDialogState({
        show: true,
        type: 'available',
        title: `Nova Versão Disponível - v${data.version}`,
        message: 'Uma nova versão do MMOSinal está disponível para download.',
        detail: 'Baixe a nova versão para acessar as últimas funcionalidades e correções.',
        version: data.version,
        releaseNotes: data.releaseNotes
      })
    }

    const handleUpdateRestarting = (data: { message: string; detail: string }) => {
      setUpdateDialogState({
        show: true,
        type: 'restarting',
        message: data.message,
        detail: data.detail
      })
    }

    const handleUpdateDownloadProgress = (progress: any) => {
      setUpdateDialogState(prev => ({
        ...prev,
        type: 'downloading',
        progress: Math.round(progress.percent),
        detail: `${Math.round(progress.transferred / 1024 / 1024)} MB de ${Math.round(progress.total / 1024 / 1024)} MB`
      }))
    }

    const handleUpdateDownloaded = (info: any) => {
      setUpdateDialogState(prev => ({ ...prev, show: false, type: null }))
      // The restart dialog will be shown by handleShowRestartDialog
    }

    const handleManualUpdateAvailable = (data: { version: string; releaseDate?: string; releaseName?: string; releaseNotes?: string }) => {
      setUpdateDialogState({
        show: true,
        type: 'available',
        title: `Nova Versão Disponível - v${data.version}`,
        message: 'Uma nova versão do MMOSinal está disponível para download.',
        detail: 'Baixe a nova versão para acessar as últimas funcionalidades e correções.',
        version: data.version,
        releaseNotes: data.releaseNotes
      })
    }

    const handleManualUpdateNotAvailable = (data: { version: string }) => {
      setUpdateDialogState({
        show: true,
        type: 'no-update',
        title: 'Aplicativo Atualizado',
        message: 'Você já possui a versão mais recente do aplicativo.',
        version: data.version
      })
    }

    const handleManualUpdateError = (data: { error: string }) => {
      setUpdateDialogState({
        show: true,
        type: 'error',
        title: 'Erro na Verificação',
        message: 'Não foi possível verificar por atualizações.',
        detail: data.error
      })
    }

    // Listen for update events
    const removeShowRestartDialogListener = window.electronAPI.update?.onShowRestartDialog?.(handleShowRestartDialog)
    const removeUpdateCheckingListener = window.electronAPI.update?.onUpdateChecking?.(handleUpdateChecking)
    const removeUpdateAvailableListener = window.electronAPI.update?.onUpdateAvailable?.(handleUpdateAvailable)
    const removeUpdateNotAvailableListener = window.electronAPI.update?.onUpdateNotAvailable?.(handleUpdateNotAvailable)
    const removeUpdateErrorListener = window.electronAPI.update?.onUpdateError?.(handleUpdateError)
    const removeAutoUpdateAvailableListener = window.electronAPI.update?.onAutoUpdateAvailable?.(handleAutoUpdateAvailable)
    const removeUpdateRestartingListener = window.electronAPI.update?.onUpdateRestarting?.(handleUpdateRestarting)
    const removeUpdateDownloadProgressListener = window.electronAPI.update?.onUpdateDownloadProgress?.(handleUpdateDownloadProgress)
    const removeUpdateDownloadedListener = window.electronAPI.update?.onUpdateDownloaded?.(handleUpdateDownloaded)
    const removeManualUpdateAvailableListener = window.electronAPI.update?.onManualUpdateAvailable?.(handleManualUpdateAvailable)
    const removeManualUpdateNotAvailableListener = window.electronAPI.update?.onManualUpdateNotAvailable?.(handleManualUpdateNotAvailable)
    const removeManualUpdateErrorListener = window.electronAPI.update?.onManualUpdateError?.(handleManualUpdateError)

    return () => {
      // Cleanup listeners if available
      removeShowRestartDialogListener?.()
      removeUpdateCheckingListener?.()
      removeUpdateAvailableListener?.()
      removeUpdateNotAvailableListener?.()
      removeUpdateErrorListener?.()
      removeAutoUpdateAvailableListener?.()
      removeUpdateRestartingListener?.()
      removeUpdateDownloadProgressListener?.()
      removeUpdateDownloadedListener?.()
      removeManualUpdateAvailableListener?.()
      removeManualUpdateNotAvailableListener?.()
      removeManualUpdateErrorListener?.()
    }
  }, [])

  // Monitor audio state to auto-hide popup when playback stops
  React.useEffect(() => {
    if (!audioPopup.show) return

    const checkAudioState = async () => {
      if (!window.electronAPI?.audio) return

      try {
        const state = await window.electronAPI.audio.getState()
        // If audio is not playing and not paused, hide popup
        if (!state.isPlaying && !state.isPaused) {
          setAudioPopup({ show: false, title: '', type: null })
        }
      } catch (error) {
        console.error('Error checking audio state:', error)
      }
    }

    const interval = setInterval(checkAudioState, 1000)
    return () => clearInterval(interval)
  }, [audioPopup.show])

  // Dialog control functions
  const openDialog = (type: keyof typeof dialogStates) => {
    setDialogStates(prev => ({ ...prev, [type]: true }))
  }

  const closeDialog = (type: keyof typeof dialogStates) => {
    setDialogStates(prev => ({ ...prev, [type]: false }))
    
    // For manual signal dialog, show popup when closed if there are selections
    if (type === 'sinalManual') {
      // Don't clear popup - let SinalManualDialog handle it in its close handler
    } else {
      setAudioPopup({ show: false, title: '', type: null })
    }
  }

  const minimizeDialog = (type: keyof typeof dialogStates, title: string) => {
    setDialogStates(prev => ({ ...prev, [type]: false }))
    setAudioPopup({ 
      show: true, 
      title, 
      type: type === 'hinoNacional' ? 'hino-nacional' :
            type === 'hinoColegio' ? 'hino-colegio' :
            type === 'fundoOracao' ? 'fundo-oracao' : 'sinal-manual'
    })
  }

  const maximizeFromPopup = () => {
    const { type } = audioPopup
    if (!type) return

    const dialogType = type === 'hino-nacional' ? 'hinoNacional' :
                      type === 'hino-colegio' ? 'hinoColegio' :
                      type === 'fundo-oracao' ? 'fundoOracao' : 'sinalManual'

    setDialogStates(prev => ({ ...prev, [dialogType]: true }))
    setAudioPopup({ show: false, title: '', type: null })
  }

  const closePopup = async () => {
    // Stop audio when closing popup
    if (window.electronAPI?.audio) {
      try {
        await window.electronAPI.audio.stop()
      } catch (error) {
        console.error('Error stopping audio:', error)
      }
    }
    setAudioPopup({ show: false, title: '', type: null })
  }

  const toggleTheme = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    document.documentElement.classList.toggle('dark', newTheme === 'dark')
    
    if (window.electronAPI?.database) {
      await window.electronAPI.database.setSetting('theme', newTheme)
    }
  }

  const handleNavigateBack = () => {
    setCurrentPage('main')
  }

  const handleRestartNow = async () => {
    if (!window.electronAPI?.update) return

    try {
      await window.electronAPI.update.quitAndInstall()
      setUpdateDialogState(prev => ({ ...prev, show: false }))
    } catch (error) {
      console.error('Error restarting for update:', error)
    }
  }

  const handleRestartLater = () => {
    setUpdateDialogState(prev => ({ ...prev, show: false }))
  }

  const handleDownloadUpdate = async () => {
    if (!window.electronAPI?.update) return

    try {
      setUpdateDialogState(prev => ({
        ...prev,
        type: 'downloading',
        title: 'Baixando Atualização...',
        message: 'A nova versão está sendo baixada. Por favor, aguarde.',
        progress: 0
      }))

      await window.electronAPI.update.downloadUpdate()
    } catch (error) {
      console.error('Error downloading update:', error)
      setUpdateDialogState(prev => ({ ...prev, show: false }))
    }
  }

  const handleViewReleaseNotes = () => {
    setUpdateDialogState(prev => ({
      ...prev,
      type: 'releaseNotes'
    }))
  }

  const handleCloseDialog = () => {
    setUpdateDialogState(prev => ({ ...prev, show: false, type: null }))
  }

  const handleShowCurrentVersionNotes = async (version: string) => {
    // Load changelog content for current version
    const changelogContent = await loadCurrentVersionChangelog(version)
    
    setUpdateDialogState({
      show: true,
      type: 'releaseNotes',
      title: `Notas da Versão ${version}`,
      version: version,
      releaseNotes: changelogContent
    })
  }

  const loadCurrentVersionChangelog = async (version: string): Promise<string> => {
    try {
      if (window.electronAPI?.getCurrentChangelog) {
        const result = await window.electronAPI.getCurrentChangelog()
        
        if (result.success && result.content) {
          return result.content
        }
      }
    } catch (error) {
      console.error('Error loading changelog:', error)
    }
    
    // Fallback content if CHANGELOG.md is not available or version not found
    return `**Versão ${version} - MMOSinal**

**🎯 Funcionalidades Principais**

• **System Tray**: Execução em background na bandeja do Windows
• **Modo Aleatório**: Reprodução aleatória de músicas
• **Verificação Automática**: Busca atualizações automaticamente na inicialização
• **Configurações Aprimoradas**: Auto-start funcional e minimizar para bandeja

**🔧 Correções Implementadas**

• **Sistema de Áudio**: Carregamento inicial e continuidade perfeita corrigidos
• **Detecção de Versão**: Comparação inteligente de versões disponíveis
• **Notas de Lançamento**: Remoção automática de tags HTML
• **Feedback de Reinicialização**: Loading visual durante atualizações

**💡 Melhorias na Interface**

• **Dialogs Profissionais**: 7 tipos diferentes de dialogs de atualização
• **Visual Feedback**: Cards coloridos, ícones contextuais, progress bars
• **Menu Funcional**: "Arquivo > Verificar Atualização" completamente funcional
• **UX Aprimorada**: Usuario sempre informado sobre o progresso

**🚀 Sistema de Atualização**

• **Fluxo Completo**: Verificação → Download → Instalação → Reinicialização
• **Eventos Separados**: Tratamento diferenciado para updates manuais vs automáticos
• **Error Handling**: Tratamento robusto de erros de conexão/servidor
• **Auto-Recovery**: Sistema resiliente a falhas de rede

**📋 Status**

Esta versão representa um sistema de atualização completamente refeito e profissional, oferecendo uma experiência de usuário moderna e confiável.`
  }

  const handleWelcomeComplete = async () => {
    try {
      // Mark app as initialized
      if (window.electronAPI?.settings) {
        await window.electronAPI.settings.markInitialized()
      }
      
      setNeedsSetup(false)
      
      // Check license status after setup
      const status = await window.electronAPI.license.getStatus()
      setLicenseStatus(status)
      setIsLicensed(status.licensed)
      
      console.log('Welcome flow completed, app initialized')
    } catch (error) {
      console.error('Error completing welcome flow:', error)
      setNeedsSetup(false) // Continue anyway
    }
  }

  const handleStart = async () => {
    if (!window.electronAPI?.settings) return
    await window.electronAPI.settings.setFirstRunDone()
    setNeedsSetup(false)
    
    // Check license status after setup
    try {
      const status = await window.electronAPI.license.getStatus()
      setLicenseStatus(status)
      setIsLicensed(status.licensed)
      
      // Show license dialog if not licensed and no active trial
      if (!status.licensed && !status.isTrialActive && status.needsActivation) {
        setShowLicenseDialog(true)
      }
    } catch (error) {
      console.error('Error checking license:', error)
      setIsLicensed(false)
      setShowLicenseDialog(true) // Show dialog on error to allow license activation
    }
  }

  const handleRestore = async () => {
    if (!window.electronAPI?.settings) return
    await window.electronAPI.settings.setFirstRunDone()
    setNeedsSetup(false)
    setCurrentPage('backup') // Go to backup page
  }

  const handleStartTrial = async () => {
    try {
      setLicenseError('')
      
      if (window.electronAPI?.license) {
        const result = await window.electronAPI.license.startTrial()
        
        if (result.success) {
          const status = await window.electronAPI.license.getStatus()
          setLicenseStatus(status)
          setIsLicensed(status.licensed)
          setShowLicenseDialog(false)
        } else {
          setLicenseError(result.error || 'Erro ao iniciar trial')
        }
      }
    } catch (error) {
      setLicenseError('Erro ao iniciar período de avaliação')
      console.error('Error starting trial:', error)
    }
  }

  const handleActivateLicense = async () => {
    try {
      setLicenseError('')
      
      // Navigate to license details page for activation
      setCurrentPage('license-details')
      setShowLicenseDialog(false)
    } catch (error) {
      setLicenseError('Erro ao abrir processo de ativação')
      console.error('Error activating license:', error)
    }
  }

  // Show loading while checking setup status
  if (needsSetup === null) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-blue-600 font-medium">Carregando MMOSinal...</p>
        </div>
      </div>
    )
  }

  if (needsSetup) {
    return <WelcomePage onComplete={handleWelcomeComplete} />
  }

  // Show license restriction warning for non-licensed users
  const showLicenseWarning = licenseStatus && !licenseStatus.licensed && !licenseStatus.isTrialActive

  // Block certain features if not licensed
  const isFeatureBlocked = (feature: string): boolean => {
    if (!licenseStatus) return false
    
    // Allow basic features during trial
    if (licenseStatus.isTrialActive) return false
    
    // Block premium features if not licensed
    if (!licenseStatus.licensed) {
      const blockedFeatures = ['backup', 'cloud-sync', 'advanced-scheduling']
      return blockedFeatures.includes(feature)
    }
    
    return false
  }

  if (currentPage === 'settings') {
    return (
      <ConfirmDialogProvider>
        <div className={theme}>
          <SettingsPage 
            onThemeChange={toggleTheme} 
            currentTheme={theme} 
            onNavigateBack={handleNavigateBack}
            onShortcutsChanged={loadShortcuts}
          />
          <Toaster />
        </div>
      </ConfirmDialogProvider>
    )
  }

  if (currentPage === 'backup') {
    return (
      <ConfirmDialogProvider>
        <div className={theme}>
          <BackupPage onNavigateBack={handleNavigateBack} />
          <Toaster />
        </div>
      </ConfirmDialogProvider>
    )
  }

  if (currentPage === 'shortcuts') {
    return (
      <ConfirmDialogProvider>
        <div className={theme}>
          <ShortcutConfigPage onNavigateBack={handleNavigateBack} />
          <Toaster />
        </div>
      </ConfirmDialogProvider>
    )
  }

  if (currentPage === 'about') {
    return (
      <ConfirmDialogProvider>
        <div className={theme}>
          <AboutPage onNavigateBack={handleNavigateBack} />
          <Toaster />
        </div>
      </ConfirmDialogProvider>
    )
  }

  if (currentPage === 'license-details') {
    return (
      <ConfirmDialogProvider>
        <div className={theme}>
          <LicenseDetailsPage onNavigateBack={handleNavigateBack} />
          <Toaster />
        </div>
      </ConfirmDialogProvider>
    )
  }

  if (currentPage === 'support') {
    return (
      <ConfirmDialogProvider>
        <div className={theme}>
          <SupportPage onNavigateBack={handleNavigateBack} />
          <Toaster />
        </div>
      </ConfirmDialogProvider>
    )
  }

  return (
    <ConfirmDialogProvider>
      <div className={`min-h-screen bg-background ${theme}`}>
      <div className="container mx-auto p-6">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-4xl font-bold text-primary">MMOSinal</h1>
              {licenseStatus && (
                <div className="flex flex-col">
                  {licenseStatus.isTrialActive ? (
                    <Badge variant="secondary" className="text-xs">
                      Trial - {licenseStatus.trialDaysLeft}d restantes
                    </Badge>
                  ) : licenseStatus.licensed ? (
                    <Badge variant="default" className="text-xs">
                      Licenciado
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="text-xs">
                      Não Licenciado
                    </Badge>
                  )}
                </div>
              )}
            </div>
            <p className="text-muted-foreground mt-2">Sistema de Sinal Escolar</p>
          </div>
          <div className="flex gap-2">
            {showLicenseWarning && (
              <Button 
                variant="outline" 
                className="border-orange-300 text-orange-700 hover:bg-orange-50"
                onClick={() => setShowLicenseDialog(true)}
              >
                <AlertCircle className="mr-2 h-4 w-4" />
                Ativar Licença
              </Button>
            )}
            <Button variant="outline" onClick={toggleTheme}>
              {theme === 'light' ? '🌙' : '☀️'} {theme === 'light' ? 'Escuro' : 'Claro'}
            </Button>
            <Button onClick={() => openDialog('sinalManual')}>Sinal Manual</Button>
          </div>
        </header>
        
        <main>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="dashboard" className="flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Dashboard
              </TabsTrigger>
              <TabsTrigger value="musica" className="flex items-center gap-2">
                <Music className="h-4 w-4" />
                Música
              </TabsTrigger>
              <TabsTrigger value="horarios" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Horários
              </TabsTrigger>
              <TabsTrigger value="emergencia" className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                Emergência
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="dashboard" className="space-y-6">
              {/* Emergency Status Indicator */}
              {emergencyState.isActive && emergencyState.activeType && (
                <Card className="border-red-500 bg-red-50 animate-pulse">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <AlertTriangle className="h-5 w-5 text-red-600" />
                        <div>
                          <h4 className="font-bold text-red-600">
                            🚨 EMERGÊNCIA ATIVA: {emergencyState.activeType.name.toUpperCase()}
                          </h4>
                          <p className="text-sm text-red-700">{emergencyState.activeType.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="font-mono text-lg text-red-600">
                            {Math.floor(emergencyState.duration / 60).toString().padStart(2, '0')}:
                            {(emergencyState.duration % 60).toString().padStart(2, '0')}
                          </p>
                          <p className="text-xs text-red-600">Duração</p>
                        </div>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={async () => {
                            // Stop emergency audio
                            if (window.electronAPI?.audio) {
                              await window.electronAPI.audio.stop()
                            }
                            deactivateEmergency()
                            setAudioPopup({ show: false, title: '', type: null })
                          }}
                        >
                          Finalizar
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      Hora Atual
                      {syncStatus && (
                        <div className="flex items-center gap-1">
                          {syncStatus.isSynced ? (
                            <div className="h-2 w-2 bg-green-500 rounded-full" title="Horário sincronizado online" />
                          ) : syncStatus.isOnline ? (
                            <div className="h-2 w-2 bg-yellow-500 rounded-full animate-pulse" title="Sincronizando..." />
                          ) : (
                            <div className="h-2 w-2 bg-gray-400 rounded-full" title="Usando horário do sistema" />
                          )}
                        </div>
                      )}
                    </CardTitle>
                    <Clock className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">
                      {currentTime.toLocaleTimeString('pt-BR', { 
                        hour: '2-digit', 
                        minute: '2-digit',
                        second: '2-digit'
                      })}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {currentTime.toLocaleDateString('pt-BR', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                    {timeDifference && timeDifference.hasDifference && (
                      <p className="text-xs text-orange-600 mt-1">
                        ⚠️ Horário do sistema com diferença de {timeDifference.differenceMinutes} min
                      </p>
                    )}
                    {syncStatus && syncStatus.isSynced && (
                      <p className="text-xs text-green-600 mt-1">
                        ✓ Sincronizado (±{Math.abs(syncStatus.offsetMinutes)} min)
                      </p>
                    )}
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Próximo Sinal</CardTitle>
                    <Bell className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    {nextSignal ? (
                      <>
                        <div className="text-2xl font-bold">{nextSignal.schedule.time}</div>
                        <p className="text-xs text-muted-foreground">
                          {['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][nextSignal.schedule.day_of_week]} • 
                          {nextSignal.countdown <= 60 ? (
                            <span className="text-red-600 font-semibold">
                              {nextSignal.countdown > 0 ? ` ${nextSignal.countdown}s` : ' AGORA!'}
                            </span>
                          ) : (
                            ` Em ${nextSignal.timeUntil}`
                          )}
                        </p>
                        <div className="mt-2">
                          <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary capitalize">
                            {nextSignal.schedule.folder === 'sinal' ? 'Sinal Principal' : nextSignal.schedule.folder}
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-2xl font-bold">--:--</div>
                        <p className="text-xs text-muted-foreground">
                          Nenhum sinal agendado
                        </p>
                        <div className="mt-2">
                          <span className="inline-flex items-center rounded-full bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                            Sistema Pausado
                          </span>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Status do Sistema</CardTitle>
                    <Activity className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    {currentPlayback?.isPlaying ? (
                      <>
                        <div className="text-2xl font-bold text-blue-600">Reproduzindo</div>
                        <p className="text-xs text-muted-foreground">
                          {currentPlayback.songTitle}
                        </p>
                        <div className="mt-2 flex items-center space-x-2">
                          <div className="h-2 w-2 bg-blue-500 rounded-full animate-pulse"></div>
                          <span className="text-xs text-muted-foreground capitalize">
                            {currentPlayback.type === 'schedule' ? 'Agendamento' : 
                             currentPlayback.type === 'hymn' ? 'Hino' : 'Manual'}
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-2xl font-bold text-green-600">Ativo</div>
                        <p className="text-xs text-muted-foreground">
                          Sistema funcionando normalmente
                        </p>
                        <div className="mt-2 flex items-center space-x-2">
                          <div className="h-2 w-2 bg-green-500 rounded-full"></div>
                          <span className="text-xs text-muted-foreground">Online</span>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Quick Actions */}
              <ShortcutButtons 
                shortcuts={shortcuts} 
                onShortcutClick={(shortcut) => {
                  console.log(`Shortcut executed: ${shortcut.name}`)
                  // Reload shortcuts after execution to update any changes
                  loadShortcuts()
                }}
                onOpenDialog={(dialogType, shortcut) => {
                  console.log(`Opening dialog: ${dialogType} for shortcut: ${shortcut.name}`)
                  if (dialogType === 'dynamicShortcut') {
                    setCurrentShortcut(shortcut)
                  }
                  openDialog(dialogType as keyof typeof dialogStates)
                }}
                onReorderShortcuts={(reorderedShortcuts) => {
                  // O ShortcutButtons já atualiza o banco de dados, só precisamos recarregar
                  loadShortcuts()
                }}
                isDraggable={true}
                onEditShortcut={(shortcut) => {
                  setEditingShortcut(shortcut)
                  openDialog('editShortcut')
                }}
                onDuplicateShortcut={async (shortcut) => {
                  try {
                    // Criar cópia do atalho com novo nome
                    const duplicatedShortcut = {
                      name: `${shortcut.name} (Cópia)`,
                      description: shortcut.description,
                      key_combination: `${shortcut.key_combination}+Shift`, // Modifica a tecla para evitar conflito
                      song_id: shortcut.song_id,
                      folder: shortcut.folder,
                      is_active: shortcut.is_active,
                      display_order: shortcuts.length + 1
                    }
                    
                    await window.electronAPI.database.createShortcut(duplicatedShortcut)
                    loadShortcuts()
                    
                    // Feedback visual
                    console.log('Atalho duplicado com sucesso')
                  } catch (error) {
                    console.error('Erro ao duplicar atalho:', error)
                  }
                }}
                emergencyButton={
                  <EmergencyButton
                    className="h-20 w-full"
                    onEmergencyActivated={(type) => {
                      activateEmergency({
                        id: type,
                        name: type,
                        description: `Emergência ${type}`,
                        color: 'text-red-600'
                      })
                      setAudioPopup({
                        show: true,
                        title: '🚨 EMERGÊNCIA ATIVA',
                        type: 'emergency'
                      })
                    }}
                    onOpenFullMode={() => setActiveTab('emergencia')}
                  />
                }
              />
              
              {/* Audio Player */}
              <div className="mt-8">
                <AudioPlayer isScheduledPlayback={currentPlayback?.type === 'schedule'} />
              </div>
            </TabsContent>
            
            <TabsContent value="musica">
              <MusicManager />
            </TabsContent>
            
            <TabsContent value="horarios">
              <ScheduleManager />
            </TabsContent>
            
            <TabsContent value="emergencia">
              <EmergencyMode />
            </TabsContent>
            
          </Tabs>
        </main>

        {/* Audio Dialogs */}
        <HinoNacionalDialog
          open={dialogStates.hinoNacional}
          onClose={() => closeDialog('hinoNacional')}
          onMinimize={() => minimizeDialog('hinoNacional', 'Hino Nacional')}
        />
        
        <HinoColegioDialog
          open={dialogStates.hinoColegio}
          onClose={() => closeDialog('hinoColegio')}
          onMinimize={() => minimizeDialog('hinoColegio', 'Hino do Colégio')}
        />
        
        <FundoOracaoDialog
          open={dialogStates.fundoOracao}
          onClose={() => closeDialog('fundoOracao')}
          onMinimize={() => minimizeDialog('fundoOracao', 'Fundo de Oração')}
        />
        
        <SinalManualDialog
          open={dialogStates.sinalManual}
          onClose={() => closeDialog('sinalManual')}
          onMinimize={() => minimizeDialog('sinalManual', 'Sinal Manual')}
          onForceClose={() => {
            setDialogStates(prev => ({ ...prev, sinalManual: false }))
            setAudioPopup({ show: false, title: '', type: null })
          }}
          specificFolder={currentShortcut?.folder}
        />
        
        <DynamicShortcutDialog
          open={dialogStates.dynamicShortcut}
          shortcut={currentShortcut}
          onClose={() => {
            closeDialog('dynamicShortcut')
            setCurrentShortcut(null)
          }}
          onMinimize={() => {
            setDialogStates(prev => ({ ...prev, dynamicShortcut: false }))
            setAudioPopup({
              show: true,
              title: `🎵 ${currentShortcut?.name || 'Atalho Dinâmico'}`,
              type: null
            })
          }}
        />

        <EditShortcutDialog
          open={dialogStates.editShortcut}
          shortcut={editingShortcut}
          onClose={() => {
            closeDialog('editShortcut')
            setEditingShortcut(null)
          }}
          onShortcutUpdated={() => {
            loadShortcuts()
          }}
        />

        {/* Audio Popup */}
        <AudioPopup
          show={audioPopup.show}
          title={audioPopup.title}
          onMaximize={maximizeFromPopup}
          onClose={closePopup}
        />

        {/* Update Dialog */}
        {updateDialogState.show && updateDialogState.type && (
          <UpdateDialog
            open={updateDialogState.show}
            type={updateDialogState.type}
            title={updateDialogState.title}
            message={updateDialogState.message}
            detail={updateDialogState.detail}
            version={updateDialogState.version}
            releaseNotes={updateDialogState.releaseNotes}
            progress={updateDialogState.progress}
            onClose={handleCloseDialog}
            onRestartNow={handleRestartNow}
            onRestartLater={handleRestartLater}
            onDownload={handleDownloadUpdate}
            onViewReleaseNotes={handleViewReleaseNotes}
          />
        )}

        {/* License Activation Dialog */}
        <LicenseActivationDialog
          open={showLicenseDialog}
          onClose={() => setShowLicenseDialog(false)}
          licenseStatus={licenseStatus}
          onStartTrial={handleStartTrial}
          onActivateLicense={handleActivateLicense}
          error={licenseError}
        />

        {/* Toast Notifications */}
        <Toaster />
      </div>
    </div>
    </ConfirmDialogProvider>
  )
}

function App() {
  return (
    <EmergencyStateProvider>
      <AppContent />
    </EmergencyStateProvider>
  )
}

export default App
