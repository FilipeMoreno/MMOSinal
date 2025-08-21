import React from 'react'
import { Cloud, Download, Trash2, RefreshCw, Calendar, HardDrive, AlertCircle, CheckCircle, X } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { ScrollArea } from './ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog'
import { Progress } from './ui/progress'
import { useToast } from '../hooks/useToast'
import { CloudBackup } from '../../shared/types'

interface CloudBackupManagerProps {
  isLicensed: boolean
}

export function CloudBackupManager({ isLicensed }: CloudBackupManagerProps) {
  const { toast } = useToast()
  const [cloudBackups, setCloudBackups] = React.useState<CloudBackup[]>([])
  const [loading, setLoading] = React.useState(false)
  const [syncing, setSyncing] = React.useState(false)
  const [downloadProgress, setDownloadProgress] = React.useState<{
    show: boolean
    fileName: string
    progress: number
  }>({
    show: false,
    fileName: '',
    progress: 0
  })

  React.useEffect(() => {
    if (isLicensed) {
      loadCloudBackups()
    }
  }, [isLicensed])

  const loadCloudBackups = async () => {
    if (!window.electronAPI?.cloudBackup) return

    try {
      setLoading(true)
      const backups = await window.electronAPI.cloudBackup.list()
      setCloudBackups(backups)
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

  const syncCloudBackups = async () => {
    if (!window.electronAPI?.cloudBackup) return

    try {
      setSyncing(true)
      const result = await window.electronAPI.cloudBackup.sync()
      
      if (result.success) {
        await loadCloudBackups()
        toast({
          title: 'Sincronizado',
          description: 'Backups da nuvem sincronizados com sucesso'
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error('Error syncing cloud backups:', error)
      toast({
        title: 'Erro na Sincronização',
        description: 'Não foi possível sincronizar com a nuvem',
        variant: 'destructive'
      })
    } finally {
      setSyncing(false)
    }
  }

  const downloadBackup = async (backup: CloudBackup) => {
    if (!window.electronAPI?.cloudBackup) return

    try {
      setDownloadProgress({
        show: true,
        fileName: backup.fileName,
        progress: 0
      })

      // Choose download location
      const { dialog } = window.electronAPI as any
      if (!dialog) {
        throw new Error('Dialog API not available')
      }

      const result = await dialog.showSaveDialog({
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
        backup.cloudKey, 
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

  const deleteBackup = async (backup: CloudBackup) => {
    if (!window.electronAPI?.cloudBackup) return

    if (!confirm(`Tem certeza que deseja excluir o backup "${backup.fileName}"? Esta ação não pode ser desfeita.`)) {
      return
    }

    try {
      const result = await window.electronAPI.cloudBackup.delete(backup.cloudKey)
      
      if (result.success) {
        await loadCloudBackups()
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
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'deleted':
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
            Backups na Nuvem
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Cloud className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">
              Backup automático na nuvem requer licença ativa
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

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Cloud className="h-5 w-5 text-blue-600" />
              Backups na Nuvem
            </CardTitle>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={syncCloudBackups}
                disabled={syncing}
              >
                <RefreshCw className={`mr-2 h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
                {syncing ? 'Sincronizando...' : 'Sincronizar'}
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
          ) : cloudBackups.length === 0 ? (
            <div className="text-center py-8">
              <Cloud className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-2">Nenhum backup encontrado na nuvem</p>
              <p className="text-sm text-muted-foreground">
                Os backups automáticos serão enviados para a nuvem automaticamente
              </p>
            </div>
          ) : (
            <ScrollArea className="h-96">
              <div className="space-y-2">
                {cloudBackups.map((backup) => (
                  <Card key={backup.id} className={backup.status === 'deleted' ? 'opacity-50' : ''}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {getStatusIcon(backup.status)}
                          <div>
                            <div className="font-medium">{backup.fileName}</div>
                            <div className="text-sm text-muted-foreground">
                              {formatDate(backup.uploadDate)} • {formatFileSize(backup.fileSize)}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Badge className={getStatusColor(backup.status)}>
                            {backup.status === 'uploaded' ? 'Disponível' :
                             backup.status === 'failed' ? 'Falhou' :
                             backup.status === 'deleted' ? 'Excluído' : backup.status}
                          </Badge>
                          
                          {backup.status === 'uploaded' && (
                            <div className="flex gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => downloadBackup(backup)}
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => deleteBackup(backup)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {backup.errorMessage && (
                        <div className="mt-2 p-2 bg-red-50 rounded text-sm text-red-700">
                          Erro: {backup.errorMessage}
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
    </>
  )
}