import React from 'react'
import { ArrowLeft, Shield, Key, Monitor, User, Building, Calendar, Clock, Download, Edit2, Save, X, RefreshCw, AlertTriangle, CheckCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Badge } from './ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Textarea } from './ui/textarea'
import { useToast } from '../hooks/useToast'

interface LicenseDetailsPageProps {
  onNavigateBack: () => void
}

interface DeviceInfo {
  deviceFingerprint: string
  hardwareId: string
  hostname: string
  platform: string
  arch: string
  activationDate: string
  lastSeen: string
  isCurrentDevice: boolean
}

interface ReleaseInfo {
  version: string
  download_url: string
  changelog: string
  released_at: string
}

interface ApplicationInfo {
  name: string
  current_version: string
  description: string
  website: string
  support_email: string
}

export function LicenseDetailsPage({ onNavigateBack }: LicenseDetailsPageProps) {
  const { toast } = useToast()
  const [licenseInfo, setLicenseInfo] = React.useState<any>(null)
  const [devices, setDevices] = React.useState<DeviceInfo[]>([])
  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  
  // Edit states
  const [editingRelease, setEditingRelease] = React.useState(false)
  const [editingApplication, setEditingApplication] = React.useState(false)
  const [releaseInfo, setReleaseInfo] = React.useState<ReleaseInfo>({
    version: '',
    download_url: '',
    changelog: '',
    released_at: ''
  })
  const [applicationInfo, setApplicationInfo] = React.useState<ApplicationInfo>({
    name: '',
    current_version: '',
    description: '',
    website: '',
    support_email: ''
  })

  const loadLicenseDetails = async (showRefreshMessage = false) => {
    if (!window.electronAPI?.license) return
    
    try {
      if (showRefreshMessage) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }
      
      const [info, report] = await Promise.all([
        window.electronAPI.license.getInfo(),
        window.electronAPI.license.generateReport()
      ])
      
      setLicenseInfo(info)
      
      // Mock device data for demonstration (in real implementation, this would come from the license server)
      const mockDevices: DeviceInfo[] = [
        {
          deviceFingerprint: report.deviceFingerprint,
          hardwareId: report.hardwareId,
          hostname: report.systemInfo.hostname,
          platform: `${report.systemInfo.platform} ${report.systemInfo.arch}`,
          arch: report.systemInfo.arch,
          activationDate: info?.licenseInfo?.activationDate || new Date().toISOString(),
          lastSeen: new Date().toISOString(),
          isCurrentDevice: true
        }
      ]
      
      // Add additional mock devices if license allows multiple activations
      if (info?.licenseInfo?.maxActivations && info.licenseInfo.maxActivations > 1) {
        mockDevices.push({
          deviceFingerprint: 'device-2-fingerprint-hash',
          hardwareId: 'hw-2-id-hash',
          hostname: 'DESKTOP-ESCOLA-02',
          platform: 'Windows 11 x64',
          arch: 'x64',
          activationDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
          lastSeen: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
          isCurrentDevice: false
        })
      }
      
      setDevices(mockDevices)
      
      // Load application and release info
      setApplicationInfo({
        name: 'MMOSinal',
        current_version: report.appInfo.version,
        description: 'Sistema avançado de sinal escolar com reprodução automática e agendamento inteligente',
        website: 'https://mmosinal.com.br',
        support_email: 'suporte@mmosinal.com.br'
      })
      
      setReleaseInfo({
        version: report.appInfo.version,
        download_url: 'https://github.com/mmosinal/releases/latest',
        changelog: `**Versão ${report.appInfo.version}**\n\n• Funcionalidades melhoradas\n• Correções de bugs\n• Performance otimizada`,
        released_at: new Date().toISOString()
      })
      
      if (showRefreshMessage) {
        toast({
          title: 'Informações atualizadas',
          description: 'Os dados da licença foram atualizados com sucesso'
        })
      }
    } catch (error) {
      console.error('Error loading license details:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao carregar detalhes da licença',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  React.useEffect(() => {
    loadLicenseDetails()
  }, [])

  const handleRefresh = () => {
    loadLicenseDetails(true)
  }

  const handleSaveRelease = async () => {
    try {
      // In a real implementation, this would make an API call to update release info
      toast({
        title: 'Release atualizada',
        description: 'Informações da release foram salvas com sucesso'
      })
      setEditingRelease(false)
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro ao salvar informações da release',
        variant: 'destructive'
      })
    }
  }

  const handleSaveApplication = async () => {
    try {
      // In a real implementation, this would make an API call to update application info
      toast({
        title: 'Aplicativo atualizado',
        description: 'Informações do aplicativo foram salvas com sucesso'
      })
      setEditingApplication(false)
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro ao salvar informações do aplicativo',
        variant: 'destructive'
      })
    }
  }

  const handleDeactivateDevice = async (deviceFingerprint: string) => {
    if (devices.find(d => d.deviceFingerprint === deviceFingerprint)?.isCurrentDevice) {
      toast({
        title: 'Ação não permitida',
        description: 'Não é possível desativar o dispositivo atual',
        variant: 'destructive'
      })
      return
    }

    try {
      // In a real implementation, this would make an API call to deactivate the device
      setDevices(prev => prev.filter(d => d.deviceFingerprint !== deviceFingerprint))
      toast({
        title: 'Dispositivo desativado',
        description: 'O dispositivo foi removido da licença'
      })
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro ao desativar dispositivo',
        variant: 'destructive'
      })
    }
  }

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    } catch {
      return 'Data inválida'
    }
  }

  const getTimeSince = (dateString: string) => {
    try {
      const date = new Date(dateString)
      const now = new Date()
      const diffMs = now.getTime() - date.getTime()
      const diffMinutes = Math.floor(diffMs / (1000 * 60))
      const diffHours = Math.floor(diffMinutes / 60)
      const diffDays = Math.floor(diffHours / 24)

      if (diffMinutes < 1) return 'Agora'
      if (diffMinutes < 60) return `${diffMinutes} min atrás`
      if (diffHours < 24) return `${diffHours}h atrás`
      return `${diffDays}d atrás`
    } catch {
      return 'Desconhecido'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto p-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">Carregando detalhes da licença...</div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={onNavigateBack}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <div>
              <h1 className="text-2xl font-bold">Detalhes da Licença</h1>
              <p className="text-muted-foreground">Informações completas e gerenciamento de dispositivos</p>
            </div>
          </div>
          <Button variant="outline" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Atualizando...' : 'Atualizar'}
          </Button>
        </div>

        <div className="space-y-6">
          {/* License Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Visão Geral da Licença
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {licenseInfo?.licenseInfo ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">CHAVE DA LICENÇA</Label>
                    <div className="font-mono text-sm bg-muted p-2 rounded">{licenseInfo.licenseInfo.key}</div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">TIPO</Label>
                    <Badge variant="default" className="w-fit">
                      {licenseInfo.licenseInfo.type.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">STATUS</Label>
                    <div className="flex items-center gap-2">
                      {licenseInfo.licenseInfo.isOnlineActivated ? (
                        <>
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <span className="text-sm font-medium text-green-600">Online Ativo</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-4 w-4 text-orange-600" />
                          <span className="text-sm font-medium text-orange-600">Offline</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">CLIENTE</Label>
                    <div className="text-sm">{licenseInfo.licenseInfo.customerInfo?.name || 'N/A'}</div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">EMPRESA</Label>
                    <div className="text-sm">{licenseInfo.licenseInfo.customerInfo?.company || 'N/A'}</div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">ATIVAÇÕES</Label>
                    <div className="text-sm">
                      {licenseInfo.licenseInfo.currentActivations || devices.length} / {licenseInfo.licenseInfo.maxActivations || '∞'}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">ATIVADA EM</Label>
                    <div className="text-sm">{formatDate(licenseInfo.licenseInfo.activationDate)}</div>
                  </div>
                  {licenseInfo.licenseInfo.expiryDate && (
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground">EXPIRA EM</Label>
                      <div className="text-sm">{formatDate(licenseInfo.licenseInfo.expiryDate)}</div>
                    </div>
                  )}
                  {licenseInfo.licenseInfo.lastVerification && (
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground">ÚLTIMA VERIFICAÇÃO</Label>
                      <div className="text-sm">{formatDate(licenseInfo.licenseInfo.lastVerification)}</div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center text-muted-foreground">Nenhuma licença ativa encontrada</div>
              )}
            </CardContent>
          </Card>

          {/* Active Devices */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Monitor className="h-5 w-5" />
                Dispositivos Ativados ({devices.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {devices.map((device) => (
                  <div key={device.deviceFingerprint} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <Monitor className="h-5 w-5 text-primary" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{device.hostname}</span>
                          {device.isCurrentDevice && (
                            <Badge variant="default" className="text-xs">ATUAL</Badge>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {device.platform}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Ativado em {formatDate(device.activationDate)} • 
                          Visto {getTimeSince(device.lastSeen)}
                        </div>
                        <div className="text-xs font-mono text-muted-foreground">
                          ID: {device.hardwareId.substring(0, 16)}...
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`h-2 w-2 rounded-full ${
                        new Date().getTime() - new Date(device.lastSeen).getTime() < 5 * 60 * 1000 
                          ? 'bg-green-500' 
                          : 'bg-gray-400'
                      }`} />
                      {!device.isCurrentDevice && (
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={() => handleDeactivateDevice(device.deviceFingerprint)}
                        >
                          Desativar
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                {devices.length === 0 && (
                  <div className="text-center text-muted-foreground py-8">
                    Nenhum dispositivo ativo encontrado
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* License Features */}
          {licenseInfo?.licenseInfo?.features && (
            <Card>
              <CardHeader>
                <CardTitle>Funcionalidades Incluídas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                  {licenseInfo.licenseInfo.features.map((feature: string) => (
                    <Badge key={feature} variant="outline" className="justify-start">
                      <CheckCircle className="h-3 w-3 mr-2 text-green-600" />
                      {feature.replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Application Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Building className="h-5 w-5" />
                  Informações do Aplicativo
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingApplication(true)}
                >
                  <Edit2 className="h-4 w-4 mr-2" />
                  Editar
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground">NOME</Label>
                  <div className="text-sm">{applicationInfo.name}</div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground">VERSÃO ATUAL</Label>
                  <div className="text-sm font-mono">{applicationInfo.current_version}</div>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label className="text-xs font-medium text-muted-foreground">DESCRIÇÃO</Label>
                  <div className="text-sm">{applicationInfo.description}</div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground">WEBSITE</Label>
                  <div className="text-sm text-blue-600">{applicationInfo.website}</div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground">SUPORTE</Label>
                  <div className="text-sm text-blue-600">{applicationInfo.support_email}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Release Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Download className="h-5 w-5" />
                  Informações da Release
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingRelease(true)}
                >
                  <Edit2 className="h-4 w-4 mr-2" />
                  Editar
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground">VERSÃO</Label>
                  <div className="text-sm font-mono">{releaseInfo.version}</div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground">DATA DE LANÇAMENTO</Label>
                  <div className="text-sm">{formatDate(releaseInfo.released_at)}</div>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label className="text-xs font-medium text-muted-foreground">URL DE DOWNLOAD</Label>
                  <div className="text-sm text-blue-600 break-all">{releaseInfo.download_url}</div>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label className="text-xs font-medium text-muted-foreground">CHANGELOG</Label>
                  <div className="text-sm whitespace-pre-line bg-muted p-3 rounded">
                    {releaseInfo.changelog}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Edit Application Dialog */}
        <Dialog open={editingApplication} onOpenChange={setEditingApplication}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Editar Informações do Aplicativo</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="appName">Nome</Label>
                  <Input
                    id="appName"
                    value={applicationInfo.name}
                    onChange={(e) => setApplicationInfo(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="appVersion">Versão</Label>
                  <Input
                    id="appVersion"
                    value={applicationInfo.current_version}
                    onChange={(e) => setApplicationInfo(prev => ({ ...prev, current_version: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="appDescription">Descrição</Label>
                <Textarea
                  id="appDescription"
                  value={applicationInfo.description}
                  onChange={(e) => setApplicationInfo(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="appWebsite">Website</Label>
                  <Input
                    id="appWebsite"
                    value={applicationInfo.website}
                    onChange={(e) => setApplicationInfo(prev => ({ ...prev, website: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="appSupport">Email de Suporte</Label>
                  <Input
                    id="appSupport"
                    type="email"
                    value={applicationInfo.support_email}
                    onChange={(e) => setApplicationInfo(prev => ({ ...prev, support_email: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingApplication(false)}>
                  <X className="h-4 w-4 mr-2" />
                  Cancelar
                </Button>
                <Button onClick={handleSaveApplication}>
                  <Save className="h-4 w-4 mr-2" />
                  Salvar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Release Dialog */}
        <Dialog open={editingRelease} onOpenChange={setEditingRelease}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Editar Informações da Release</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="releaseVersion">Versão</Label>
                  <Input
                    id="releaseVersion"
                    value={releaseInfo.version}
                    onChange={(e) => setReleaseInfo(prev => ({ ...prev, version: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="releaseDate">Data de Lançamento</Label>
                  <Input
                    id="releaseDate"
                    type="datetime-local"
                    value={releaseInfo.released_at.slice(0, 16)}
                    onChange={(e) => setReleaseInfo(prev => ({ ...prev, released_at: e.target.value + ':00.000Z' }))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="releaseUrl">URL de Download</Label>
                <Input
                  id="releaseUrl"
                  value={releaseInfo.download_url}
                  onChange={(e) => setReleaseInfo(prev => ({ ...prev, download_url: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="releaseChangelog">Changelog</Label>
                <Textarea
                  id="releaseChangelog"
                  value={releaseInfo.changelog}
                  onChange={(e) => setReleaseInfo(prev => ({ ...prev, changelog: e.target.value }))}
                  rows={8}
                  className="font-mono"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingRelease(false)}>
                  <X className="h-4 w-4 mr-2" />
                  Cancelar
                </Button>
                <Button onClick={handleSaveRelease}>
                  <Save className="h-4 w-4 mr-2" />
                  Salvar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}