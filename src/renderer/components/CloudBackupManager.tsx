import React from 'react'
import { Cloud, Download, Trash2, RefreshCw, Calendar, HardDrive, AlertCircle, CheckCircle, X, Upload, Database, RotateCcw } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { ScrollArea } from './ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog'
import { Progress } from './ui/progress'
import { useToast } from '../hooks/useToast'
import { useConfirmDialog } from '../hooks/useConfirmDialog'

interface CloudBackupItem {
  id: string
  fileName: string
  fileSize: number
  originalFileSize?: number
  uploadedAt: string
  uploadCompletedAt?: string
  expiresAt: string
  downloadUrl: string
  status: 'uploaded' | 'processing' | 'failed' | 'expired'
  backupHash?: string
  deviceId?: string
  appVersion?: string
  compressionRatio?: number
}

interface BackupListResponse {
  backups: CloudBackupItem[]
  totalCount: number
  usedStorage: number
  storageLimit: number
}

interface CloudBackupManagerProps {
  isLicensed: boolean
}

export function CloudBackupManager({ isLicensed }: CloudBackupManagerProps) {
  const { toast } = useToast()
  const { confirm } = useConfirmDialog()
  const [backupData, setBackupData] = React.useState<BackupListResponse | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [storageInfo, setStorageInfo] = React.useState({ used: 0, limit: 0, backupCount: 0 })
  const [isAvailable, setIsAvailable] = React.useState(false)
  const [downloadProgress, setDownloadProgress] = React.useState<{
    show: boolean
    fileName: string
    progress: number
  }>({
    show: false,
    fileName: '',
    progress: 0
  })

  const [uploadProgress, setUploadProgress] = React.useState<{
    show: boolean
    fileName: string
    progress: number
    isTest?: boolean
    isBackground?: boolean
  }>({
    show: false,
    fileName: '',
    progress: 0,
    isTest: false,
    isBackground: false
  })

  React.useEffect(() => {
    checkAvailability()
    if (isLicensed) {
      loadCloudBackups()
      loadStorageInfo()
    }

    // Listen for upload progress events
    const handleUploadProgress = (event: any, progressData: {
      progress: number
      fileName: string
      isTest?: boolean
      isBackground?: boolean
    }) => {
      setUploadProgress({
        show: true,
        fileName: progressData.fileName,
        progress: progressData.progress,
        isTest: progressData.isTest,
        isBackground: progressData.isBackground
      })

      // Hide progress after completion with delay
      if (progressData.progress >= 100) {
        setTimeout(() => {
          setUploadProgress(prev => ({ ...prev, show: false }))
          // Refresh backup list after successful upload
          if (isLicensed) {
            loadCloudBackups()
            loadStorageInfo()
          }
        }, 2000)
      }
    }

    // Setup event listener
    if (window.electronAPI?.on) {
      window.electronAPI.on('cloud-backup-upload-progress', handleUploadProgress)
    }

    // Cleanup
    return () => {
      if (window.electronAPI?.removeListener) {
        window.electronAPI.removeListener('cloud-backup-upload-progress', handleUploadProgress)
      }
    }
  }, [isLicensed])

  const checkAvailability = async () => {
    try {
      const available = await window.electronAPI?.cloudBackup?.isAvailable()
      setIsAvailable(available || false)
    } catch (error) {
      setIsAvailable(false)
    }
  }

  const loadCloudBackups = async () => {
    if (!window.electronAPI?.cloudBackup) return

    try {
      setLoading(true)
      const response = await window.electronAPI.cloudBackup.list()
      setBackupData(response)
    } catch (error) {
      console.error('Error loading cloud backups:', error)
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar backups da nuvem',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  const loadStorageInfo = async () => {
    try {
      const info = await window.electronAPI?.cloudBackup?.getStorageInfo()
      setStorageInfo(info || { used: 0, limit: 0, backupCount: 0 })
    } catch (error) {
      console.error('Error loading storage info:', error)
    }
  }

  const refreshBackups = async () => {
    if (!window.electronAPI?.cloudBackup) return

    try {
      setLoading(true)
      await loadCloudBackups()
      await loadStorageInfo()
      
      toast({
        title: 'Lista Atualizada',
        description: 'Backups na nuvem foram atualizados com sucesso'
      })
    } catch (error) {
      console.error('Error refreshing backups:', error)
      toast({
        title: 'Erro ao Atualizar',
        description: 'Não foi possível atualizar a lista de backups',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  const downloadBackup = async (backup: CloudBackupItem) => {
    if (!window.electronAPI?.cloudBackup) return

    try {
      setDownloadProgress({
        show: true,
        fileName: backup.fileName,
        progress: 0
      })

      // Choose download location
      if (!window.electronAPI?.dialog) {
        throw new Error('Dialog API not available')
      }

      const result = await window.electronAPI.dialog.showSaveDialog({
        title: 'Salvar Backup',
        defaultPath: backup.fileName,
        filters: [
          { name: 'Backup MMOSinal', extensions: ['mmosinal'] },
          { name: 'Todos os arquivos', extensions: ['*'] }
        ]
      })

      if (result.canceled || !result.filePath) {
        setDownloadProgress({ show: false, fileName: '', progress: 0 })
        return
      }

      // Simulate download progress
      const progressInterval = setInterval(() => {
        setDownloadProgress(prev => ({
          ...prev,
          progress: Math.min(prev.progress + 10, 90)
        }))
      }, 200)

      const downloadResult = await window.electronAPI.cloudBackup.download(
        backup.id, 
        result.filePath
      )

      clearInterval(progressInterval)

      if (downloadResult.success) {
        setDownloadProgress(prev => ({ ...prev, progress: 100 }))
        
        setTimeout(() => {
          setDownloadProgress({ show: false, fileName: '', progress: 0 })
          toast({
            title: 'Download Concluído',
            description: `Backup salvo em: ${result.filePath}`
          })
        }, 1000)
      } else {
        throw new Error(downloadResult.error)
      }
    } catch (error) {
      console.error('Error downloading backup:', error)
      setDownloadProgress({ show: false, fileName: '', progress: 0 })
      toast({
        title: 'Erro no Download',
        description: 'Não foi possível baixar o backup',
        variant: 'destructive'
      })
    }
  }

  const deleteBackup = async (backup: CloudBackupItem) => {
    if (!window.electronAPI?.cloudBackup) return

    const confirmed = await confirm({
      title: 'Excluir Backup',
      description: `Tem certeza que deseja excluir o backup "${backup.fileName}"? Esta ação não pode ser desfeita.`,
      confirmText: 'Excluir',
      cancelText: 'Cancelar',
      variant: 'destructive'
    })

    if (!confirmed) return

    try {
      const result = await window.electronAPI.cloudBackup.delete(backup.id)
      
      if (result.success) {
        await loadCloudBackups()
        await loadStorageInfo()
        toast({
          title: 'Backup Excluído',
          description: 'Backup removido da nuvem com sucesso'
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error('Error deleting backup:', error)
      toast({
        title: 'Erro ao Excluir',
        description: 'Não foi possível excluir o backup',
        variant: 'destructive'
      })
    }
  }

  const restoreBackup = async (backup: CloudBackupItem) => {
    if (!window.electronAPI?.cloudBackup) return

    const confirmed = await confirm({
      title: 'Restaurar Backup',
      description: `Tem certeza que deseja restaurar o backup "${backup.fileName}"? Esta ação irá substituir todos os dados atuais pelos dados do backup selecionado. O aplicativo será reiniciado após a restauração.`,
      confirmText: 'Restaurar',
      cancelText: 'Cancelar',
      variant: 'destructive'
    })

    if (!confirmed) return

    try {
      // First download the backup to a temporary location
      const tempResult = await window.electronAPI.cloudBackup.downloadTemp(backup.id)
      
      if (!tempResult.success || !tempResult.filePath) {
        throw new Error(tempResult.error || 'Erro ao baixar backup temporário')
      }

      // Then restore from the temporary file
      if (window.electronAPI.backup?.restoreWithProgress) {
        const result = await window.electronAPI.backup.restoreWithProgress(tempResult.filePath)
        
        if (result.success) {
          toast({
            title: 'Restauração Iniciada',
            description: 'O backup está sendo restaurado. O aplicativo será reiniciado em breve.',
          })
        } else {
          throw new Error(result.error || 'Erro ao restaurar backup')
        }
      } else {
        throw new Error('API de restauração não disponível')
      }
    } catch (error) {
      console.error('Error restoring backup:', error)
      toast({
        title: 'Erro na Restauração',
        description: 'Não foi possível restaurar o backup da nuvem',
        variant: 'destructive'
      })
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
  }

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleString('pt-BR')
  }

  const formatStorageUsage = (used: number, limit: number): string => {
    const usedMB = Math.round(used / (1024 * 1024))
    const limitMB = Math.round(limit / (1024 * 1024))
    const percentage = limit > 0 ? Math.round((used / limit) * 100) : 0
    return `${usedMB}MB / ${limitMB}MB (${percentage}%)`
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'uploaded':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'failed':
        return <AlertCircle className="h-4 w-4 text-red-600" />
      case 'deleted':
        return <X className="h-4 w-4 text-gray-400" />
      default:
        return <Cloud className="h-4 w-4 text-blue-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'uploaded':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'processing':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'expired':
        return 'bg-gray-100 text-gray-800 border-gray-200'
      default:
        return 'bg-blue-100 text-blue-800 border-blue-200'
    }
  }

  if (!isLicensed) {
    return (
      <Card className="border-orange-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cloud className="h-5 w-5 text-orange-600" />
            Backups na Nuvem via SaaS
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Cloud className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">
              Backup na nuvem requer licença ativa (não disponível em período de teste)
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Os backups são enviados diretamente para o painel SaaS que gerencia o armazenamento.
            </p>
            <Button variant="outline" disabled>
              <Cloud className="mr-2 h-4 w-4" />
              Funcionalidade Premium
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!isAvailable) {
    return (
      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cloud className="h-5 w-5 text-red-600" />
            Backups na Nuvem - Serviço Temporariamente Indisponível
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">
              Serviço de backup na nuvem temporariamente indisponível
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Verifique sua conexão com a internet e tente novamente em alguns instantes.
            </p>
            <Button variant="outline" onClick={refreshBackups}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Atualizar
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 mb-2">
                <Cloud className="h-5 w-5 text-blue-600" />
                Backups na Nuvem via SaaS
              </CardTitle>
              {storageInfo.limit > 0 && (
                <div className="text-sm text-muted-foreground">
                  <Database className="inline h-4 w-4 mr-1" />
                  {formatStorageUsage(storageInfo.used, storageInfo.limit)} • {storageInfo.backupCount} backup(s)
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={refreshBackups}
                disabled={loading}
              >
                <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Atualizando...' : 'Atualizar'}
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Carregando backups da nuvem...</p>
            </div>
          ) : !backupData || backupData.backups.length === 0 ? (
            <div className="text-center py-8">
              <Cloud className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-2">Nenhum backup encontrado na nuvem</p>
              <p className="text-sm text-muted-foreground">
                Os backups são enviados via SaaS para a nuvem automaticamente
              </p>
            </div>
          ) : (
            <ScrollArea className="h-96">
              <div className="space-y-2">
                {backupData.backups.map((backup) => (
                  <Card key={backup.id} className={backup.status === 'expired' || backup.status === 'failed' ? 'opacity-50' : ''}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {getStatusIcon(backup.status)}
                          <div>
                            <div className="font-medium">{backup.fileName}</div>
                            <div className="text-sm text-muted-foreground">
                              {formatDate(backup.uploadedAt)} • {formatFileSize(backup.fileSize)}
                              {backup.compressionRatio && backup.compressionRatio > 0 && (
                                <span className="text-green-600"> • {backup.compressionRatio.toFixed(1)}% compressão</span>
                              )}
                            </div>
                            {backup.appVersion && (
                              <div className="text-xs text-blue-600">
                                Versão: {backup.appVersion}
                              </div>
                            )}
                            {backup.expiresAt && (
                              <div className="text-xs text-orange-600">
                                Expira em: {formatDate(backup.expiresAt)}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Badge className={getStatusColor(backup.status)}>
                            {backup.status === 'uploaded' ? 'Disponível' :
                             backup.status === 'processing' ? 'Processando' :
                             backup.status === 'failed' ? 'Falhou' :
                             backup.status === 'expired' ? 'Expirado' : backup.status}
                          </Badge>
                          
                          {backup.status === 'uploaded' && (
                            <div className="flex gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => restoreBackup(backup)}
                                title="Restaurar backup"
                              >
                                <RotateCcw className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => downloadBackup(backup)}
                                title="Baixar backup"
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => deleteBackup(backup)}
                                title="Excluir backup"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {backup.status === 'failed' && (
                        <div className="mt-2 p-2 bg-red-50 rounded text-sm text-red-700">
                          Falha no upload do backup
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Download Progress Dialog */}
      <Dialog open={downloadProgress.show} onOpenChange={() => setDownloadProgress({ show: false, fileName: '', progress: 0 })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Baixando Backup</DialogTitle>
            <DialogDescription>
              Fazendo download de {downloadProgress.fileName}...
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <Progress value={downloadProgress.progress} className="w-full" />
            <div className="text-center text-sm text-muted-foreground">
              {downloadProgress.progress}% concluído
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Upload Progress Dialog */}
      <Dialog 
        open={uploadProgress.show && !uploadProgress.isBackground} 
        onOpenChange={() => setUploadProgress(prev => ({ ...prev, show: false }))}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              {uploadProgress.isTest ? 'Testando' : 'Enviando'} Backup
            </DialogTitle>
            <DialogDescription>
              {uploadProgress.isTest 
                ? `Fazendo upload de teste: ${uploadProgress.fileName}...`
                : `Enviando backup para a nuvem: ${uploadProgress.fileName}...`
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <Progress value={uploadProgress.progress} className="w-full" />
            <div className="text-center text-sm text-muted-foreground">
              {uploadProgress.progress}% concluído
              {uploadProgress.progress >= 100 && (
                <div className="text-green-600 mt-1">
                  ✓ Upload concluído com sucesso
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Background Upload Progress (toast-like notification) */}
      {uploadProgress.show && uploadProgress.isBackground && (
        <div className="fixed bottom-4 right-4 bg-white border border-gray-200 rounded-lg shadow-lg p-4 min-w-80 z-50">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium">Upload em andamento</span>
            </div>
            <button 
              onClick={() => setUploadProgress(prev => ({ ...prev, show: false }))}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-2">
            <div className="text-xs text-gray-600">{uploadProgress.fileName}</div>
            <Progress value={uploadProgress.progress} className="w-full h-2" />
            <div className="text-xs text-center text-gray-500">
              {uploadProgress.progress}% concluído
            </div>
          </div>
        </div>
      )}
    </>
  )
}