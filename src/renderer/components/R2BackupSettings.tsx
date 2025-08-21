import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Switch } from './ui/switch'
import { Badge } from './ui/badge'
import { Alert, AlertDescription } from './ui/alert'
import { Cloud, CloudOff, Upload, Download, Trash2, Settings, Check, X, AlertCircle, Info } from 'lucide-react'
import { useToast } from '../hooks/useToast'
import type { R2Config, R2BackupListItem } from '@/shared/types'

interface R2BackupSettingsProps {
  onBackupUploaded?: () => void
}

export default function R2BackupSettings({ onBackupUploaded }: R2BackupSettingsProps) {
  const { toast } = useToast()
  
  // Configuration state
  const [config, setConfig] = useState<R2Config>({
    accountId: '',
    accessKeyId: '',
    secretAccessKey: '',
    bucketName: '',
    endpoint: '',
    region: 'auto'
  })
  
  // UI state
  const [isConfigured, setIsConfigured] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [backupList, setBackupList] = useState<R2BackupListItem[]>([])
  const [isLoadingBackups, setIsLoadingBackups] = useState(false)
  const [autoUploadEnabled, setAutoUploadEnabled] = useState(false)

  // Load initial configuration
  useEffect(() => {
    loadConfiguration()
  }, [])

  const loadConfiguration = async () => {
    try {
      const [configResult, isConfiguredResult] = await Promise.all([
        window.electronAPI.r2.getConfiguration(),
        window.electronAPI.r2.isConfigured()
      ])
      
      if (configResult) {
        setConfig({
          ...config,
          ...configResult
        })
      }
      
      setIsConfigured(isConfiguredResult)
      
      if (isConfiguredResult) {
        loadBackupList()
      }
    } catch (error) {
      console.error('Error loading R2 configuration:', error)
    }
  }

  const loadBackupList = async () => {
    if (!isConfigured) return
    
    setIsLoadingBackups(true)
    try {
      const backups = await window.electronAPI.r2.listBackups()
      setBackupList(backups)
    } catch (error) {
      console.error('Error loading backup list:', error)
      toast({
        title: "Erro ao carregar backups",
        description: "Não foi possível carregar a lista de backups do R2",
        variant: "destructive"
      })
    } finally {
      setIsLoadingBackups(false)
    }
  }

  const handleSaveConfiguration = async () => {
    // Validate required fields
    if (!config.accountId || !config.accessKeyId || !config.secretAccessKey || !config.bucketName) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos obrigatórios",
        variant: "destructive"
      })
      return
    }

    setIsLoading(true)
    try {
      const result = await window.electronAPI.r2.configure(config)
      
      if (result.success) {
        setIsConfigured(true)
        toast({
          title: "Configuração salva",
          description: "Cloudflare R2 configurado com sucesso"
        })
        loadBackupList()
      } else {
        toast({
          title: "Erro na configuração",
          description: result.error || "Erro desconhecido ao configurar R2",
          variant: "destructive"
        })
      }
    } catch (error) {
      toast({
        title: "Erro na configuração",
        description: error instanceof Error ? error.message : "Erro desconhecido",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleTestConnection = async () => {
    setIsLoading(true)
    try {
      const result = await window.electronAPI.r2.testConnection()
      
      if (result.success) {
        toast({
          title: "Conexão bem-sucedida",
          description: "Conectado ao Cloudflare R2 com sucesso"
        })
      } else {
        toast({
          title: "Falha na conexão",
          description: result.error || "Não foi possível conectar ao R2",
          variant: "destructive"
        })
      }
    } catch (error) {
      toast({
        title: "Erro no teste",
        description: error instanceof Error ? error.message : "Erro desconhecido",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleUploadBackup = async () => {
    try {
      // Create a new backup first
      const backupResult = await window.electronAPI.backup.create()
      
      if (!backupResult.success) {
        toast({
          title: "Erro ao criar backup",
          description: backupResult.error || "Erro desconhecido",
          variant: "destructive"
        })
        return
      }

      // Upload to R2
      const uploadResult = await window.electronAPI.r2.uploadBackup(backupResult.filePath!)
      
      if (uploadResult.success) {
        toast({
          title: "Backup enviado",
          description: "Backup enviado para Cloudflare R2 com sucesso"
        })
        loadBackupList()
        onBackupUploaded?.()
      } else {
        toast({
          title: "Erro no upload",
          description: uploadResult.error || "Erro desconhecido ao enviar backup",
          variant: "destructive"
        })
      }
    } catch (error) {
      toast({
        title: "Erro no upload",
        description: error instanceof Error ? error.message : "Erro desconhecido",
        variant: "destructive"
      })
    }
  }

  const handleDownloadBackup = async (backup: R2BackupListItem) => {
    try {
      // Show file dialog
      const result = await window.electronAPI.backup.selectFile()
      if (!result.filePaths || result.filePaths.length === 0) return

      const downloadResult = await window.electronAPI.r2.downloadBackup(backup.key, result.filePaths[0])
      
      if (downloadResult.success) {
        toast({
          title: "Backup baixado",
          description: `Backup salvo em: ${result.filePaths[0]}`
        })
      } else {
        toast({
          title: "Erro no download",
          description: downloadResult.error || "Erro desconhecido ao baixar backup",
          variant: "destructive"
        })
      }
    } catch (error) {
      toast({
        title: "Erro no download",
        description: error instanceof Error ? error.message : "Erro desconhecido",
        variant: "destructive"
      })
    }
  }

  const handleDeleteBackup = async (backup: R2BackupListItem) => {
    if (!confirm(`Deseja excluir o backup de ${new Date(backup.lastModified).toLocaleDateString()}?`)) {
      return
    }

    try {
      const result = await window.electronAPI.r2.deleteBackup(backup.key)
      
      if (result.success) {
        toast({
          title: "Backup excluído",
          description: "Backup removido do R2 com sucesso"
        })
        loadBackupList()
      } else {
        toast({
          title: "Erro ao excluir",
          description: result.error || "Erro desconhecido ao excluir backup",
          variant: "destructive"
        })
      }
    } catch (error) {
      toast({
        title: "Erro ao excluir",
        description: error instanceof Error ? error.message : "Erro desconhecido",
        variant: "destructive"
      })
    }
  }

  const handleClearConfiguration = async () => {
    if (!confirm('Deseja remover a configuração do Cloudflare R2? Isso não excluirá os backups já enviados.')) {
      return
    }

    try {
      const result = await window.electronAPI.r2.clearConfiguration()
      
      if (result.success) {
        setIsConfigured(false)
        setConfig({
          accountId: '',
          accessKeyId: '',
          secretAccessKey: '',
          bucketName: '',
          endpoint: '',
          region: 'auto'
        })
        setBackupList([])
        toast({
          title: "Configuração removida",
          description: "Configuração do R2 removida com sucesso"
        })
      }
    } catch (error) {
      toast({
        title: "Erro ao remover configuração",
        description: error instanceof Error ? error.message : "Erro desconhecido",
        variant: "destructive"
      })
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  return (
    <div className="space-y-6">
      {/* Configuration Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Cloud className="h-5 w-5" />
                Cloudflare R2
                {isConfigured && (
                  <Badge variant="default" className="ml-2">
                    <Check className="h-3 w-3 mr-1" />
                    Configurado
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                Configure o Cloudflare R2 para backup em nuvem dos seus dados
              </CardDescription>
            </div>
            {isConfigured && (
              <Button variant="outline" size="sm" onClick={handleClearConfiguration}>
                <Settings className="h-4 w-4 mr-2" />
                Remover Config
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              O Cloudflare R2 oferece armazenamento de objetos compatível com S3. 
              Configure suas credenciais para fazer backup automático dos dados.
            </AlertDescription>
          </Alert>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="accountId">Account ID *</Label>
              <Input
                id="accountId"
                type="text"
                value={config.accountId}
                onChange={(e) => setConfig({ ...config, accountId: e.target.value })}
                placeholder="Seu Account ID do Cloudflare"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bucketName">Nome do Bucket *</Label>
              <Input
                id="bucketName"
                type="text"
                value={config.bucketName}
                onChange={(e) => setConfig({ ...config, bucketName: e.target.value })}
                placeholder="nome-do-bucket"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="accessKeyId">Access Key ID *</Label>
              <Input
                id="accessKeyId"
                type="text"
                value={config.accessKeyId}
                onChange={(e) => setConfig({ ...config, accessKeyId: e.target.value })}
                placeholder="Sua Access Key"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="secretAccessKey">Secret Access Key *</Label>
              <Input
                id="secretAccessKey"
                type="password"
                value={config.secretAccessKey}
                onChange={(e) => setConfig({ ...config, secretAccessKey: e.target.value })}
                placeholder="Sua Secret Key"
              />
            </div>
          </div>

          {/* Advanced Settings */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Switch 
                id="advanced"
                checked={showAdvanced}
                onCheckedChange={setShowAdvanced}
              />
              <Label htmlFor="advanced">Configurações avançadas</Label>
            </div>
            
            {showAdvanced && (
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="space-y-2">
                  <Label htmlFor="endpoint">Endpoint (opcional)</Label>
                  <Input
                    id="endpoint"
                    type="text"
                    value={config.endpoint || ''}
                    onChange={(e) => setConfig({ ...config, endpoint: e.target.value })}
                    placeholder="https://accountid.r2.cloudflarestorage.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="region">Região</Label>
                  <Input
                    id="region"
                    type="text"
                    value={config.region || 'auto'}
                    onChange={(e) => setConfig({ ...config, region: e.target.value })}
                    placeholder="auto"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button 
              onClick={handleSaveConfiguration}
              disabled={isLoading}
              className="flex-1"
            >
              {isLoading ? 'Salvando...' : 'Salvar Configuração'}
            </Button>
            {isConfigured && (
              <Button
                variant="outline"
                onClick={handleTestConnection}
                disabled={isLoading}
              >
                Testar Conexão
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Backup Management */}
      {isConfigured && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Gerenciar Backups
            </CardTitle>
            <CardDescription>
              Envie e gerencie seus backups no Cloudflare R2
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Button onClick={handleUploadBackup}>
                <Upload className="h-4 w-4 mr-2" />
                Criar e Enviar Backup
              </Button>
              <Button variant="outline" onClick={loadBackupList} disabled={isLoadingBackups}>
                Atualizar Lista
              </Button>
            </div>

            <hr className="my-4" />

            {/* Backup List */}
            <div className="space-y-2">
              <h4 className="font-medium">Backups na Nuvem</h4>
              
              {isLoadingBackups ? (
                <div className="text-center py-4 text-muted-foreground">
                  Carregando backups...
                </div>
              ) : backupList.length === 0 ? (
                <div className="text-center py-4 text-muted-foreground">
                  Nenhum backup encontrado
                </div>
              ) : (
                <div className="space-y-2">
                  {backupList.map((backup, index) => (
                    <div key={backup.key} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium">
                          Backup #{backupList.length - index}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(backup.lastModified).toLocaleString('pt-BR')} • {formatFileSize(backup.size)}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadBackup(backup)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteBackup(backup)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}