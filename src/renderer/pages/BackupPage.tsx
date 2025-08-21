import React from 'react'
import { ArrowLeft, Download, Upload, Settings, Trash2, RefreshCw, Calendar, Clock, HardDrive, Share } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Switch } from '../components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Badge } from '../components/ui/badge'
import { ScrollArea } from '../components/ui/scroll-area'
import { BackupConfirmDialog } from '../components/BackupConfirmDialog'
import { BackupRestoreDialog } from '../components/BackupRestoreDialog'
import { CloudBackupManager } from '../components/CloudBackupManager'
import { useToast } from '../hooks/useToast'
import { LicenseStatus } from '../../shared/types'

interface BackupPageProps {
  onNavigateBack: () => void
}

interface BackupItem {
  name: string
  path: string
  size: number
  created: Date
  isAuto: boolean
}

interface BackupMetadata {
  version: string
  created_at: string
  app_version: string
  hash: string
  file_count: number
  database_size: number
}


function BackupPage({ onNavigateBack }: BackupPageProps) {
  const { toast } = useToast()
  const [autoBackupEnabled, setAutoBackupEnabled] = React.useState(true)
  const [backupInterval, setBackupInterval] = React.useState('24')
  const [backupList, setBackupList] = React.useState<BackupItem[]>([])
  const [loading, setLoading] = React.useState(false)
  const [licenseStatus, setLicenseStatus] = React.useState<LicenseStatus | null>(null)
  const [confirmDialog, setConfirmDialog] = React.useState<{
    open: boolean
    type: 'restore' | 'delete' | 'cleanup'
    title: string
    message: string
    detail?: string
    onConfirm: () => void
  }>({
    open: false,
    type: 'restore',
    title: '',
    message: '',
    onConfirm: () => {}
  })
  const [restoreDialog, setRestoreDialog] = React.useState<{
    open: boolean
    backupPath: string
    metadata?: BackupMetadata
  }>({
    open: false,
    backupPath: '',
    metadata: undefined
  })

  React.useEffect(() => {
    loadSettings()
    loadBackupList()
    loadLicenseStatus()
  }, [])

  const loadLicenseStatus = async () => {
    try {
      if (window.electronAPI?.license) {
        const status = await window.electronAPI.license.getStatus()
        setLicenseStatus(status)
      }
    } catch (error) {
      console.error('Error loading license status:', error)
    }
  }

  const loadSettings = async () => {
    if (!window.electronAPI?.database) return

    try {
      const enabled = await window.electronAPI.database.getSetting('auto_backup_enabled')
      const interval = await window.electronAPI.database.getSetting('auto_backup_interval')
      
      setAutoBackupEnabled(enabled === '1')
      setBackupInterval(interval || '24')
    } catch (error) {
      console.error('Error loading backup settings:', error)
    }
  }

  const loadBackupList = async () => {
    if (!window.electronAPI?.backup) return

    try {
      const list = await window.electronAPI.backup.getList()
      setBackupList(list)
    } catch (error) {
      console.error('Error loading backup list:', error)
    }
  }

  const saveSettings = async () => {
    if (!window.electronAPI?.database || !window.electronAPI?.backup) return

    try {
      await window.electronAPI.database.setSetting('auto_backup_enabled', autoBackupEnabled ? '1' : '0')
      await window.electronAPI.database.setSetting('auto_backup_interval', backupInterval)
      
      if (autoBackupEnabled) {
        await window.electronAPI.backup.startAuto()
      } else {
        await window.electronAPI.backup.stopAuto()
      }
    } catch (error) {
      console.error('Error saving backup settings:', error)
    }
  }

  const handleCreateBackup = async () => {
    if (!window.electronAPI?.backup) return

    try {
      setLoading(true)
      const result = await window.electronAPI.backup.create()
      if (result.success) {
        toast({
          title: "Backup Criado",
          description: `Backup manual criado com sucesso!`,
          variant: "success",
        })
        loadBackupList()
      } else {
        toast({
          title: "Erro no Backup",
          description: `Erro ao criar backup: ${result.error}`,
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Erro no Backup",
        description: "Erro inesperado ao criar backup",
        variant: "destructive",
      })
      console.error('Error creating backup:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateAutoBackup = async () => {
    if (!window.electronAPI?.backup) return

    try {
      setLoading(true)
      const result = await window.electronAPI.backup.createAuto()
      if (result.success) {
        toast({
          title: "Backup Automático Criado",
          description: "Backup automático criado com sucesso!",
          variant: "success",
        })
        loadBackupList()
      } else {
        toast({
          title: "Erro no Backup",
          description: `Erro ao criar backup automático: ${result.error}`,
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Erro no Backup",
        description: "Erro inesperado ao criar backup automático",
        variant: "destructive",
      })
      console.error('Error creating auto backup:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRestoreBackup = async (filePath: string) => {
    if (!window.electronAPI?.backup) return

    try {
      // First, let user select backup file and get metadata
      const selection = await window.electronAPI.backup.validate(filePath)
      if (selection.valid && selection.metadata) {
        setRestoreDialog({
          open: true,
          backupPath: filePath,
          metadata: selection.metadata
        })
      } else {
        toast({
          title: "Erro ao Selecionar Backup",
          description: selection.error || "Erro ao selecionar arquivo de backup",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Erro ao Selecionar Backup",
        description: "Erro inesperado ao selecionar backup",
        variant: "destructive",
      })
      console.error('Error selecting backup file:', error)
    }
  }

  const handleDeleteBackup = (filePath: string) => {
    setConfirmDialog({
      open: true,
      type: 'delete',
      title: 'Excluir Backup',
      message: 'Tem certeza que deseja excluir este backup?',
      detail: 'Esta ação não pode ser desfeita.',
      onConfirm: async () => {
        if (!window.electronAPI?.backup) return
        
        try {
          await window.electronAPI.backup.delete(filePath)
          loadBackupList()
          toast({
            title: "Backup Excluído",
            description: "O backup foi excluído com sucesso.",
            variant: "success",
          })
        } catch (error) {
          console.error('Error deleting backup:', error)
          toast({
            title: "Erro ao Excluir",
            description: "Ocorreu um erro ao excluir o backup.",
            variant: "destructive",
          })
        }
        setConfirmDialog({ ...confirmDialog, open: false })
      }
    })
  }

  const handleExportBackup = async (fileName: string) => {
    if (!window.electronAPI?.backup) return;

    try {
      setLoading(true);
      const result = await window.electronAPI.backup.export(fileName);
      if (result.success) {
        toast({
          title: "Backup Exportado",
          description: "O backup foi exportado com sucesso.",
          variant: "success",
        });
      } else {
        toast({
          title: "Erro ao Exportar",
          description: `Ocorreu um erro ao exportar o backup: ${result.error}`,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erro ao Exportar",
        description: "Ocorreu um erro inesperado ao exportar o backup.",
        variant: "destructive",
      });
      console.error('Error exporting backup:', error);
    } finally {
      setLoading(false);
    }
  };

  const confirmRestoreBackup = async () => {
    if (!window.electronAPI?.backup || !restoreDialog.backupPath) return

    try {
      setLoading(true)
      const result = await window.electronAPI.backup.restoreFromFile(restoreDialog.backupPath)
      if (result.success) {
        toast({
          title: "Backup Restaurado",
          description: "Backup restaurado com sucesso! O aplicativo será reiniciado.",
          variant: "success",
        })
        // Aguarda um pouco para o toast ser visível e depois reinicia
        setTimeout(() => {
          window.electronAPI.app.restart()
        }, 2000)
      } else {
        toast({
          title: "Erro na Restauração",
          description: `Erro ao restaurar backup: ${result.error}`,
          variant: "destructive",
        })
        setLoading(false)
      }
    } catch (error) {
      toast({
        title: "Erro na Restauração",
        description: "Erro inesperado ao restaurar backup",
        variant: "destructive",
      })
      console.error('Error restoring backup:', error)
      setLoading(false)
    } finally {
      // Não fecha o diálogo aqui se o reinício for bem-sucedido
      // setRestoreDialog({ open: false, backupPath: '', metadata: undefined })
    }
  }

  const handleCleanupOldBackups = () => {
    setConfirmDialog({
      open: true,
      type: 'cleanup',
      title: 'Limpar Backups Antigos',
      message: 'Esta ação irá remover todos os backups automáticos com mais de 7 dias.',
      detail: 'Esta operação não pode ser desfeita.',
      onConfirm: async () => {
        if (!window.electronAPI?.backup) return
        
        try {
          await window.electronAPI.backup.cleanupOld()
          loadBackupList()
          console.log('Backups antigos removidos com sucesso!')
        } catch (error) {
          console.error('Error cleaning up old backups:', error)
        }
        setConfirmDialog({ ...confirmDialog, open: false })
      }
    })
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat('pt-BR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date))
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
          <h1 className="text-3xl font-bold text-primary">Backup e Restauração</h1>
          <p className="text-muted-foreground mt-2">Gerencie backups do sistema e configure backup automático</p>
        </header>
        
        <main className="space-y-6">
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="h-5 w-5" />
                Ações Rápidas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Button 
                  className="h-16 flex flex-col gap-2"
                  onClick={handleCreateBackup}
                  disabled={loading}
                >
                  <Download className="h-5 w-5" />
                  <span>Criar Backup Manual</span>
                </Button>
                <Button 
                  variant="outline"
                  className="h-16 flex flex-col gap-2"
                  onClick={handleCreateAutoBackup}
                  disabled={loading}
                >
                  <RefreshCw className="h-5 w-5" />
                  <span>Backup Automático Agora</span>
                </Button>
                <Button 
                  variant="outline"
                  className="h-16 flex flex-col gap-2"
                  onClick={async () => {
                    if (!window.electronAPI?.backup) return

                    try {
                      // First, let user select backup file and get metadata
                      const selection = await window.electronAPI.backup.selectFile()
                      if (selection.success && selection.filePath) {
                        setRestoreDialog({
                          open: true,
                          backupPath: selection.filePath,
                          metadata: selection.metadata
                        })
                      } else if (selection.error !== 'Seleção cancelada pelo usuário') {
                        toast({
                          title: "Erro ao Selecionar Backup",
                          description: selection.error || "Erro ao selecionar arquivo de backup",
                          variant: "destructive",
                        })
                      }
                    } catch (error) {
                      toast({
                        title: "Erro ao Selecionar Backup",
                        description: "Erro inesperado ao selecionar backup",
                        variant: "destructive",
                      })
                      console.error('Error selecting backup file:', error)
                    }
                  }}
                  disabled={loading}
                >
                  <Upload className="h-5 w-5" />
                  <span>Restaurar Backup</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Auto Backup Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Configurações de Backup Automático
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="font-medium">Backup Automático</p>
                  <p className="text-sm text-muted-foreground">
                    Cria backups automaticamente em intervalos regulares
                  </p>
                </div>
                <Switch
                  checked={autoBackupEnabled}
                  onCheckedChange={(checked) => {
                    setAutoBackupEnabled(checked)
                    // Auto-save when changed
                    setTimeout(saveSettings, 100)
                  }}
                />
              </div>
              
              {autoBackupEnabled && (
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="font-medium">Intervalo de Backup</p>
                    <p className="text-sm text-muted-foreground">
                      Frequência dos backups automáticos
                    </p>
                  </div>
                  <Select
                    value={backupInterval}
                    onValueChange={(value) => {
                      setBackupInterval(value)
                      setTimeout(saveSettings, 100)
                    }}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">A cada 1 hora</SelectItem>
                      <SelectItem value="6">A cada 6 horas</SelectItem>
                      <SelectItem value="12">A cada 12 horas</SelectItem>
                      <SelectItem value="24">A cada 24 horas</SelectItem>
                      <SelectItem value="48">A cada 2 dias</SelectItem>
                      <SelectItem value="72">A cada 3 dias</SelectItem>
                      <SelectItem value="168">A cada semana</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm">
                  <strong>Nota:</strong> O sistema também criará um backup automaticamente sempre que o aplicativo for fechado.
                  Backups automáticos são mantidos por 7 dias e depois removidos automaticamente.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Backup List */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2">
                <HardDrive className="h-5 w-5" />
                Backups Disponíveis ({backupList.length})
              </CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={loadBackupList}
                  disabled={loading}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Atualizar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCleanupOldBackups}
                  disabled={loading}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Limpar Antigos
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-80">
                <div className="space-y-2">
                  {backupList.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <HardDrive className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Nenhum backup encontrado</p>
                      <p className="text-sm">Crie seu primeiro backup usando os botões acima</p>
                    </div>
                  ) : (
                    backupList.map((backup, index) => (
                      <Card key={index} className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-sm">{backup.name}</h4>
                              <Badge variant={backup.isAuto ? 'secondary' : 'default'}>
                                {backup.isAuto ? 'Automático' : 'Manual'}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatDate(backup.created)}
                              </span>
                              <span className="flex items-center gap-1">
                                <HardDrive className="h-3 w-3" />
                                {formatFileSize(backup.size)}
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleExportBackup(backup.name)}
                            >
                              <Share className="h-4 w-4 mr-2" />
                              Exportar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleRestoreBackup(backup.name)}
                            >
                              <Upload className="h-4 w-4 mr-2" />
                              Restaurar
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDeleteBackup(backup.name)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Excluir
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Cloud Backup Manager */}
          <CloudBackupManager 
            isLicensed={licenseStatus?.licensed || licenseStatus?.isTrialActive || false}
          />
        </main>

        <BackupConfirmDialog
          open={confirmDialog.open}
          type={confirmDialog.type}
          title={confirmDialog.title}
          message={confirmDialog.message}
          detail={confirmDialog.detail}
          onConfirm={confirmDialog.onConfirm}
          onCancel={() => setConfirmDialog({ ...confirmDialog, open: false })}
        />

        <BackupRestoreDialog
          open={restoreDialog.open}
          backupName={restoreDialog.backupPath}
          metadata={restoreDialog.metadata}
          onConfirm={confirmRestoreBackup}
          onCancel={() => setRestoreDialog({ open: false, backupPath: '', metadata: undefined })}
        />

      </div>
    </div>
  )
}

export default BackupPage