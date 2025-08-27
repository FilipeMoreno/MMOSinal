import { useState, useEffect } from 'react'
import {
  Download,
  Upload,
  Trash2,
  File,
  Clock,
  CheckCircle, RefreshCw,
  HardDrive,
  Settings2,
  Play
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Progress } from './ui/progress'
import { Alert, AlertDescription } from './ui/alert'
import { Switch } from './ui/switch'
import { Label } from './ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { useToast } from '../hooks/useToast'
import { useConfirmDialog } from '../hooks/useConfirmDialog'
import { CloudBackupManager } from './CloudBackupManager'

interface BackupFile {
  name: string
  path: string
  size: number
  created: Date
  isAuto: boolean
}

interface RestoreProgressInfo {
  stage: 'validation' | 'database' | 'cleanup' | 'extraction' | 'verification' | 'complete'
  message: string
  progress: number
  filesProcessed?: number
  totalFiles?: number
}

export function BackupManager() {
  const { toast } = useToast()
  const { confirm } = useConfirmDialog()
  
  // Estados do componente
  const [backupList, setBackupList] = useState<BackupFile[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const [restoreProgress, setRestoreProgress] = useState<RestoreProgressInfo | null>(null)
  
  // Estados das configurações de auto-backup
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(false)
  const [autoBackupInterval, setAutoBackupInterval] = useState('24')
  
  // Estados de estatísticas
  const [stats, setStats] = useState({
    totalBackups: 0,
    totalSize: 0,
    lastBackup: null as Date | null,
    nextBackup: null as Date | null
  })
  
  // Estado da licença
  const [isLicensed, setIsLicensed] = useState(false)

  // Carregar dados iniciais
  useEffect(() => {
    loadBackupList()
    loadSettings()
    loadStats()
    loadLicenseStatus()
    
    // Listener para progresso de restauração
    const handleRestoreProgress = (event: any, progress: RestoreProgressInfo) => {
      setRestoreProgress(progress)
      
      if (progress.stage === 'complete') {
        if (progress.progress === 100) {
          toast({
            title: "Restauração Concluída",
            description: progress.message,
            variant: "success",
          })
        }
        
        // Limpar progresso após 3 segundos
        setTimeout(() => {
          setRestoreProgress(null)
          setRestoring(false)
        }, 3000)
      }
    }

    if (window.electronAPI) {
      // @ts-ignore - evento customizado
      window.electronAPI.on?.('backup-restore-progress', handleRestoreProgress)
    }

    return () => {
      if (window.electronAPI) {
        // @ts-ignore - remover listener
        window.electronAPI.removeListener?.('backup-restore-progress', handleRestoreProgress)
      }
    }
  }, [])

  const loadLicenseStatus = async () => {
    if (!window.electronAPI?.license) return
    
    try {
      const status = await window.electronAPI.license.getStatus()
      setIsLicensed(status.licensed && status.status === 'active')
    } catch (error) {
      console.error('Error loading license status:', error)
      setIsLicensed(false)
    }
  }

  const loadBackupList = async () => {
    if (!window.electronAPI?.backup) return
    
    try {
      setLoading(true)
      const backups = await window.electronAPI.backup.getList()
      setBackupList(backups)
      
      // Calcular estatísticas
      const totalSize = backups.reduce((sum, backup) => sum + backup.size, 0)
      const sortedBackups = [...backups].sort((a, b) => b.created.getTime() - a.created.getTime())
      
      setStats({
        totalBackups: backups.length,
        totalSize,
        lastBackup: sortedBackups[0]?.created || null,
        nextBackup: null // TODO: calcular baseado no intervalo
      })
    } catch (error) {
      console.error('Error loading backup list:', error)
      toast({
        title: "Erro",
        description: "Erro ao carregar lista de backups",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const loadSettings = async () => {
    if (!window.electronAPI?.database) return
    
    try {
      const settings = await window.electronAPI.database.getAllSettings()
      setAutoBackupEnabled(settings.auto_backup_enabled === '1')
      setAutoBackupInterval(settings.auto_backup_interval || '24')
    } catch (error) {
      console.error('Error loading backup settings:', error)
    }
  }

  const loadStats = async () => {
    // TODO: Implementar carregamento de estatísticas mais detalhadas
  }

  const createBackup = async () => {
    if (!window.electronAPI?.backup) return
    
    try {
      setCreating(true)
      
      const result = await window.electronAPI.backup.create()
      
      if (result.success) {
        toast({
          title: "Backup Criado",
          description: "Backup manual criado com sucesso",
          variant: "success",
        })
        await loadBackupList()
      } else {
        toast({
          title: "Erro no Backup",
          description: result.error || "Erro ao criar backup",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error creating backup:', error)
      toast({
        title: "Erro",
        description: "Erro inesperado ao criar backup",
        variant: "destructive",
      })
    } finally {
      setCreating(false)
    }
  }

  const restoreBackup = async (backupPath: string) => {
    const confirmed = await confirm({
      title: 'Restaurar Backup',
      description: 'Esta ação irá substituir todos os dados atuais pelos dados do backup selecionado. O aplicativo será reiniciado após a restauração. Deseja continuar?',
      confirmText: 'Restaurar',
      cancelText: 'Cancelar',
      variant: 'destructive'
    })

    if (!confirmed || !window.electronAPI?.backup) return

    try {
      setRestoring(true)
      setRestoreProgress({
        stage: 'validation',
        message: 'Iniciando restauração...',
        progress: 0
      })

      const result = await window.electronAPI.backup.restoreWithProgress(backupPath)
      
      if (!result.success) {
        toast({
          title: "Erro na Restauração",
          description: result.error || "Erro ao restaurar backup",
          variant: "destructive",
        })
        setRestoring(false)
        setRestoreProgress(null)
      }
      // Sucesso será tratado pelo listener de progresso
    } catch (error) {
      console.error('Error restoring backup:', error)
      toast({
        title: "Erro",
        description: "Erro inesperado durante a restauração",
        variant: "destructive",
      })
      setRestoring(false)
      setRestoreProgress(null)
    }
  }

  const deleteBackup = async (backupPath: string, backupName: string) => {
    const confirmed = await confirm({
      title: 'Excluir Backup',
      description: `Deseja realmente excluir o backup "${backupName}"? Esta ação não pode ser desfeita.`,
      confirmText: 'Excluir',
      cancelText: 'Cancelar',
      variant: 'destructive'
    })

    if (!confirmed || !window.electronAPI?.backup) return

    try {
      const result = await window.electronAPI.backup.delete(backupPath)
      
      if (result.success) {
        toast({
          title: "Backup Excluído",
          description: "Backup removido com sucesso",
          variant: "success",
        })
        await loadBackupList()
      } else {
        toast({
          title: "Erro",
          description: result.error || "Erro ao excluir backup",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error deleting backup:', error)
      toast({
        title: "Erro",
        description: "Erro inesperado ao excluir backup",
        variant: "destructive",
      })
    }
  }

  const exportBackup = async (backupName: string) => {
    if (!window.electronAPI?.backup) return

    try {
      const result = await window.electronAPI.backup.export(backupName)
      
      if (result.success) {
        toast({
          title: "Backup Exportado",
          description: "Backup exportado com sucesso",
          variant: "success",
        })
      } else {
        toast({
          title: "Erro",
          description: result.error || "Erro ao exportar backup",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error exporting backup:', error)
      toast({
        title: "Erro",
        description: "Erro inesperado ao exportar backup",
        variant: "destructive",
      })
    }
  }

  const handleAutoBackupToggle = async (enabled: boolean) => {
    if (!window.electronAPI?.database || !window.electronAPI?.backup) return

    try {
      await window.electronAPI.database.setSetting('auto_backup_enabled', enabled ? '1' : '0')
      
      if (enabled) {
        await window.electronAPI.backup.startAuto()
      } else {
        await window.electronAPI.backup.stopAuto()
      }
      
      setAutoBackupEnabled(enabled)
      
      toast({
        title: enabled ? "Auto-backup Ativado" : "Auto-backup Desativado",
        description: enabled 
          ? `Backups automáticos serão criados a cada ${autoBackupInterval} horas` 
          : "Backups automáticos foram desativados",
        variant: "success",
      })
    } catch (error) {
      console.error('Error toggling auto backup:', error)
      toast({
        title: "Erro",
        description: "Erro ao alterar configuração de auto-backup",
        variant: "destructive",
      })
    }
  }

  const handleIntervalChange = async (interval: string) => {
    if (!window.electronAPI?.database) return

    try {
      await window.electronAPI.database.setSetting('auto_backup_interval', interval)
      setAutoBackupInterval(interval)
      
      // Reiniciar auto-backup se estiver ativo
      if (autoBackupEnabled && window.electronAPI?.backup) {
        await window.electronAPI.backup.stopAuto()
        await window.electronAPI.backup.startAuto()
      }
      
      toast({
        title: "Configuração Atualizada",
        description: `Intervalo de backup alterado para ${interval} horas`,
        variant: "success",
      })
    } catch (error) {
      console.error('Error updating backup interval:', error)
      toast({
        title: "Erro",
        description: "Erro ao alterar intervalo de backup",
        variant: "destructive",
      })
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date)
  }

  const getStageIcon = (stage: string) => {
    switch (stage) {
      case 'validation': return <CheckCircle className="h-4 w-4 text-blue-500" />
      case 'database': return <HardDrive className="h-4 w-4 text-green-500" />
      case 'cleanup': return <Trash2 className="h-4 w-4 text-yellow-500" />
      case 'extraction': return <Download className="h-4 w-4 text-purple-500" />
      case 'verification': return <CheckCircle className="h-4 w-4 text-blue-500" />
      case 'complete': return <CheckCircle className="h-4 w-4 text-green-500" />
      default: return <RefreshCw className="h-4 w-4 animate-spin" />
    }
  }

  return (
    <div className="space-y-6">
      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total de Backups</p>
                <p className="text-2xl font-bold">{stats.totalBackups}</p>
              </div>
              <File className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Espaço Usado</p>
                <p className="text-2xl font-bold">{formatFileSize(stats.totalSize)}</p>
              </div>
              <HardDrive className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Último Backup</p>
                <p className="text-lg font-semibold">
                  {stats.lastBackup ? formatDate(stats.lastBackup).split(' ')[0] : 'Nenhum'}
                </p>
              </div>
              <Clock className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <p className={`text-lg font-semibold ${autoBackupEnabled ? 'text-green-600' : 'text-gray-500'}`}>
                  {autoBackupEnabled ? 'Ativo' : 'Inativo'}
                </p>
              </div>
              <div className={`h-3 w-3 rounded-full ${autoBackupEnabled ? 'bg-green-500' : 'bg-gray-400'}`} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progresso de Restauração */}
      {restoreProgress && (
        <Alert className="border-blue-200 bg-blue-50">
          <div className="flex items-center gap-3">
            {getStageIcon(restoreProgress.stage)}
            <div className="flex-1">
              <AlertDescription className="mb-2">
                <strong>{restoreProgress.message}</strong>
              </AlertDescription>
              <div className="space-y-2">
                <Progress value={restoreProgress.progress} className="w-full" />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Progresso: {restoreProgress.progress.toFixed(0)}%</span>
                  {restoreProgress.filesProcessed && restoreProgress.totalFiles && (
                    <span>
                      {restoreProgress.filesProcessed} de {restoreProgress.totalFiles} arquivos
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Alert>
      )}

      {/* Configurações de Auto-backup */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            Configurações de Auto-backup
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Backup Automático</Label>
              <p className="text-sm text-muted-foreground">
                Criar backups automaticamente em intervalos regulares
              </p>
            </div>
            <Switch
              checked={autoBackupEnabled}
              onCheckedChange={handleAutoBackupToggle}
              disabled={loading}
            />
          </div>

          {autoBackupEnabled && (
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Label>Intervalo</Label>
                <p className="text-sm text-muted-foreground">
                  Frequência dos backups automáticos
                </p>
              </div>
              <Select value={autoBackupInterval} onValueChange={handleIntervalChange}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 hora</SelectItem>
                  <SelectItem value="6">6 horas</SelectItem>
                  <SelectItem value="12">12 horas</SelectItem>
                  <SelectItem value="24">24 horas</SelectItem>
                  <SelectItem value="48">48 horas</SelectItem>
                  <SelectItem value="168">1 semana</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Ações de Backup */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Gerenciar Backups
            </div>
            <div className="flex gap-2">
              <Button
                onClick={loadBackupList}
                variant="outline"
                size="sm"
                disabled={loading}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Atualizar
              </Button>
              <Button
                onClick={createBackup}
                disabled={creating || restoring}
                size="sm"
              >
                {creating ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Criar Backup
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin mr-2" />
              <span className="text-muted-foreground">Carregando backups...</span>
            </div>
          ) : backupList.length === 0 ? (
            <div className="text-center py-8">
              <File className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Nenhum backup encontrado</p>
              <p className="text-sm text-muted-foreground">
                Clique em "Criar Backup" para criar seu primeiro backup
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {backupList.map((backup) => (
                <div
                  key={backup.path}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <div className={`h-3 w-3 rounded-full ${backup.isAuto ? 'bg-blue-500' : 'bg-green-500'}`} />
                    <div>
                      <p className="font-medium">{backup.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(backup.created)} • {formatFileSize(backup.size)}
                        {backup.isAuto && ' • Automático'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={() => exportBackup(backup.name)}
                      variant="outline"
                      size="sm"
                      disabled={restoring}
                    >
                      <Upload className="h-4 w-4" />
                    </Button>
                    <Button
                      onClick={() => restoreBackup(backup.path)}
                      variant="outline"
                      size="sm"
                      disabled={restoring}
                    >
                      {restoring ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      onClick={() => deleteBackup(backup.path, backup.name)}
                      variant="outline"
                      size="sm"
                      disabled={restoring}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      {/* Cloud Backup Section */}
      <CloudBackupManager isLicensed={isLicensed} />
    </div>
  )
}