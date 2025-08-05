import React, { useState, useEffect } from 'react'
import { ArrowLeft, Download, RefreshCw, CheckCircle, AlertCircle, Loader, Info, Github } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { UpdateDialog } from '../components/UpdateDialog'
import { useToast } from '../hooks/useToast'

interface UpdateInfo {
  version: string
  releaseDate?: string
  releaseName?: string
  releaseNotes?: string
}

interface UpdateStatus {
  isUpdateAvailable: boolean
  isUpdateDownloaded: boolean
  currentVersion: string
}

interface AboutPageProps {
  onNavigateBack: () => void
}

function AboutPage({ onNavigateBack }: AboutPageProps) {
  const { toast } = useToast()
  const [appVersion, setAppVersion] = useState<string>('')
  const [updateStatusText, setUpdateStatusText] = useState<string>('')
  const [updateState, setUpdateState] = useState<'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'error'>('idle')
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null)
  const [downloadProgress, setDownloadProgress] = useState<number>(0)
  const [showReleaseNotesDialog, setShowReleaseNotesDialog] = useState<boolean>(false)
  const [showRestartDialog, setShowRestartDialog] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  const resetUpdateState = () => {
    setUpdateState('idle')
    setUpdateInfo(null)
    setDownloadProgress(0)
    setError('')
    setUpdateStatusText('Pronto para verificar atualizações')
  }

  const handleCheckForUpdates = async () => {
    try {
      setUpdateState('checking')
      setUpdateStatusText('Verificando atualizações...')
      setError('')
      
      const result = await window.electronAPI.update.checkForUpdates()
      
      if (result.success) {
        if (result.updateAvailable) {
          setUpdateState('available')
          setUpdateStatusText(`Nova versão disponível: v${result.version}`)
          setUpdateInfo({
            version: result.version || '',
            releaseDate: result.releaseDate,
            releaseName: result.releaseName,
            releaseNotes: result.releaseNotes
          })
          
          toast({
            title: "Atualização disponível",
            description: `Nova versão v${result.version} está disponível`,
            variant: "default",
          })
        } else {
          setUpdateState('idle')
          setUpdateStatusText('Seu aplicativo está na versão mais recente')
          
          toast({
            title: "Nenhuma atualização",
            description: "Você já está usando a versão mais recente",
            variant: "default",
          })
        }
      } else {
        throw new Error(result.error || 'Erro desconhecido')
      }
    } catch (error: any) {
      setUpdateState('error')
      setError(error.message)
      setUpdateStatusText('Erro ao verificar atualizações')
      
      toast({
        title: "Erro na verificação",
        description: error.message,
        variant: "destructive",
      })
    }
  }

  const handleDownloadUpdate = async () => {
    try {
      setUpdateState('downloading')
      setUpdateStatusText('Iniciando download...')
      
      const result = await window.electronAPI.update.downloadUpdate()
      
      if (!result.success) {
        throw new Error(result.error || 'Falha no download')
      }
    } catch (error: any) {
      setUpdateState('error')
      setError(error.message)
      setUpdateStatusText('Erro no download')
      
      toast({
        title: "Erro no download",
        description: error.message,
        variant: "destructive",
      })
    }
  }

  const handleQuitAndInstall = () => {
    try {
      window.electronAPI.update.quitAndInstall()
    } catch (error: any) {
      toast({
        title: "Erro na instalação",
        description: error.message,
        variant: "destructive",
      })
    }
  }

  useEffect(() => {
    // Get app version
    const initializeComponent = async () => {
      try {
        const version = await window.electronAPI.getAppVersion()
        setAppVersion(version)
        
        // Get initial update status
        const status = await window.electronAPI.update.getStatus()
        if (status.success) {
          if (status.isUpdateDownloaded) {
            setUpdateState('downloaded')
            setUpdateStatusText('Atualização pronta para instalação')
          } else if (status.isUpdateAvailable) {
            setUpdateState('available')
            setUpdateStatusText(`Atualização disponível: v${status.currentVersion}`)
          } else {
            setUpdateState('idle')
            setUpdateStatusText('Pronto para verificar atualizações')
          }
        } else {
          setUpdateState('idle')
          setUpdateStatusText('Pronto para verificar atualizações')
        }
      } catch (error: any) {
        console.error('Error initializing About page:', error)
        setUpdateState('idle')
        setUpdateStatusText('Pronto para verificar atualizações')
      }
    }
    
    initializeComponent()

    // Setup event listeners for update events
    const cleanupFunctions: (() => void)[] = []

    if (window.electronAPI.update?.onUpdateChecking) {
      const cleanup = window.electronAPI.update.onUpdateChecking(() => {
        setUpdateState('checking')
        setUpdateStatusText('Verificando atualizações...')
        setError('')
      })
      cleanupFunctions.push(cleanup)
    }

    if (window.electronAPI.update?.onUpdateAvailable) {
      const cleanup = window.electronAPI.update.onUpdateAvailable((info: any) => {
        setUpdateState('available')
        setUpdateStatusText(`Nova versão disponível: v${info.version}`)
        setUpdateInfo(info)
        
        toast({
          title: "Atualização encontrada",
          description: `Nova versão v${info.version} está disponível`,
          variant: "default",
        })
      })
      cleanupFunctions.push(cleanup)
    }

    if (window.electronAPI.update?.onUpdateNotAvailable) {
      const cleanup = window.electronAPI.update.onUpdateNotAvailable((info: any) => {
        setUpdateState('idle')
        setUpdateStatusText('Seu aplicativo está na versão mais recente')
      })
      cleanupFunctions.push(cleanup)
    }

    if (window.electronAPI.update?.onUpdateError) {
      const cleanup = window.electronAPI.update.onUpdateError((errorData: any) => {
        setUpdateState('error')
        setError(errorData.error || errorData)
        setUpdateStatusText('Erro na atualização')
        
        toast({
          title: "Erro na atualização",
          description: errorData.error || 'Erro desconhecido',
          variant: "destructive",
        })
      })
      cleanupFunctions.push(cleanup)
    }

    if (window.electronAPI.update?.onUpdateDownloadProgress) {
      const cleanup = window.electronAPI.update.onUpdateDownloadProgress((progress: any) => {
        setUpdateState('downloading')
        setDownloadProgress(Math.round(progress.percent))
        setUpdateStatusText(`Baixando atualização: ${Math.round(progress.percent)}%`)
      })
      cleanupFunctions.push(cleanup)
    }

    if (window.electronAPI.update?.onUpdateDownloaded) {
      const cleanup = window.electronAPI.update.onUpdateDownloaded((info: any) => {
        setUpdateState('downloaded')
        setUpdateStatusText('Atualização baixada com sucesso!')
        setDownloadProgress(100)
        
        toast({
          title: "Download concluído",
          description: `Atualização v${info.version} pronta para instalação`,
          variant: "success",
        })
        
        setShowRestartDialog(true)
      })
      cleanupFunctions.push(cleanup)
    }

    if (window.electronAPI.update?.onShowRestartDialog) {
      const cleanup = window.electronAPI.update.onShowRestartDialog((data: any) => {
        setShowRestartDialog(true)
      })
      cleanupFunctions.push(cleanup)
    }

    // Cleanup function
    return () => {
      cleanupFunctions.forEach(cleanup => cleanup())
    }
  }, [toast])

  const getUpdateStatusIcon = () => {
    switch (updateState) {
      case 'checking':
        return <Loader className="h-5 w-5 animate-spin text-blue-600" />
      case 'available':
        return <Info className="h-5 w-5 text-orange-600" />
      case 'downloading':
        return <Download className="h-5 w-5 text-blue-600" />
      case 'downloaded':
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-600" />
      default:
        return <CheckCircle className="h-5 w-5 text-gray-400" />
    }
  }

  const getUpdateStatusColor = () => {
    switch (updateState) {
      case 'available':
        return 'text-orange-600'
      case 'downloading':
        return 'text-blue-600'
      case 'downloaded':
        return 'text-green-600'
      case 'error':
        return 'text-red-600'
      default:
        return 'text-muted-foreground'
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6">
        <header className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={onNavigateBack}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Button>
          </div>
          <h1 className="text-3xl font-bold text-primary">Sobre o MMOSinal</h1>
          <p className="text-muted-foreground mt-2">Informações sobre o aplicativo e gerenciamento de atualizações.</p>
        </header>
        
        <main className="space-y-6">
          {/* Application Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="h-5 w-5" />
                Informações do Aplicativo
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium">Versão Atual</p>
                  <p className="text-2xl font-bold text-primary">v{appVersion}</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Desenvolvedor</p>
                  <p className="text-lg">Filipe Moreno</p>
                </div>
              </div>
              
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground mb-2">
                  Sistema de gerenciamento de sinais escolares desenvolvido com Electron + React
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                  onClick={() => window.open('https://github.com/filipemoreno/MMOSinal', '_blank')}
                >
                  <Github className="h-4 w-4" />
                  Ver no GitHub
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Update Management */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="h-5 w-5" />
                Gerenciamento de Atualizações
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Status Display */}
              <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                {getUpdateStatusIcon()}
                <div className="flex-1">
                  <p className={`font-medium ${getUpdateStatusColor()}`}>
                    {updateStatusText}
                  </p>
                  {error && (
                    <p className="text-sm text-red-600 mt-1">{error}</p>
                  )}
                </div>
              </div>

              {/* Progress Bar for Downloads */}
              {updateState === 'downloading' && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progresso do Download</span>
                    <span>{downloadProgress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${downloadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3">
                {/* Check for Updates Button */}
                <Button 
                  onClick={handleCheckForUpdates} 
                  disabled={updateState === 'checking' || updateState === 'downloading'}
                  className="flex items-center gap-2"
                >
                  {updateState === 'checking' ? (
                    <Loader className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  {updateState === 'checking' ? 'Verificando...' : 'Verificar Atualizações'}
                </Button>

                {/* Download Button */}
                {updateState === 'available' && (
                  <Button 
                    onClick={handleDownloadUpdate}
                    className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700"
                  >
                    <Download className="h-4 w-4" />
                    Baixar Atualização
                  </Button>
                )}

                {/* Install Button */}
                {updateState === 'downloaded' && (
                  <Button 
                    onClick={handleQuitAndInstall}
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Reiniciar e Instalar
                  </Button>
                )}

                {/* Release Notes Button */}
                {updateInfo && updateInfo.releaseNotes && (
                  <Button
                    variant="outline"
                    onClick={() => setShowReleaseNotesDialog(true)}
                    className="flex items-center gap-2"
                  >
                    <Info className="h-4 w-4" />
                    Ver Notas de Lançamento
                  </Button>
                )}

                {/* Reset Button for errors */}
                {updateState === 'error' && (
                  <Button
                    variant="outline"
                    onClick={resetUpdateState}
                    className="flex items-center gap-2"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Tentar Novamente
                  </Button>
                )}
              </div>

              {/* Update Info */}
              {updateInfo && updateState === 'available' && (
                <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                  <h4 className="font-semibold text-orange-800 mb-2">
                    Nova Versão Disponível: v{updateInfo.version}
                  </h4>
                  {updateInfo.releaseDate && (
                    <p className="text-sm text-orange-700 mb-2">
                      Data de Lançamento: {new Date(updateInfo.releaseDate).toLocaleDateString('pt-BR')}
                    </p>
                  )}
                  {updateInfo.releaseName && (
                    <p className="text-sm text-orange-700">
                      {updateInfo.releaseName}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>

      {/* Dialogs */}
      {showReleaseNotesDialog && updateInfo && (
        <UpdateDialog
          open={showReleaseNotesDialog}
          type="releaseNotes"
          title={`Notas de Lançamento v${updateInfo.version}`}
          message={updateInfo.releaseNotes}
          onClose={() => setShowReleaseNotesDialog(false)}
        />
      )}

      {showRestartDialog && (
        <UpdateDialog
          open={showRestartDialog}
          type="downloaded"
          title="Atualização Pronta"
          message="A atualização foi baixada com sucesso. Deseja reiniciar o aplicativo agora para aplicar as alterações?"
          detail="O aplicativo será fechado e reaberto automaticamente com a nova versão."
          onClose={() => setShowRestartDialog(false)}
          onRestartNow={handleQuitAndInstall}
          onRestartLater={() => setShowRestartDialog(false)}
        />
      )}
    </div>
  )
}

export default AboutPage
