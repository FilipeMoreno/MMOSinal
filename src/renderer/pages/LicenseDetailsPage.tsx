import React from 'react'
import { ArrowLeft, Key, Calendar, Shield, AlertCircle, CheckCircle, Clock, Globe, Trash2 } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { Progress } from '../components/ui/progress'
import { useToast } from '../hooks/useToast'
import { LicenseActivationDialog } from '../components/LicenseActivationDialog'
import { LicenseStatus } from '../../shared/types'

interface LicenseDetailsPageProps {
  onNavigateBack: () => void
}

export default function LicenseDetailsPage({ onNavigateBack }: LicenseDetailsPageProps) {
  const { toast } = useToast()
  const [licenseStatus, setLicenseStatus] = React.useState<LicenseStatus | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [activationDialogOpen, setActivationDialogOpen] = React.useState(false)
  const [isProcessing, setIsProcessing] = React.useState(false)
  const [deviceId, setDeviceId] = React.useState<string>('')
  const [error, setError] = React.useState<string>('')

  React.useEffect(() => {
    loadLicenseStatus()
    loadDeviceId()
  }, [])

  const loadLicenseStatus = async () => {
    try {
      setLoading(true)
      if (window.electronAPI?.license) {
        const status = await window.electronAPI.license.getStatus()
        setLicenseStatus(status)
      }
    } catch (error) {
      console.error('Error loading license status:', error)
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar o status da licença',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  const loadDeviceId = async () => {
    try {
      if (window.electronAPI?.license) {
        const id = await window.electronAPI.license.getDeviceId()
        setDeviceId(id)
      }
    } catch (error) {
      console.error('Error loading device ID:', error)
    }
  }

  const handleStartTrial = async () => {
    try {
      setIsProcessing(true)
      setError('')
      
      if (window.electronAPI?.license) {
        const result = await window.electronAPI.license.startTrial()
        
        if (result.success) {
          toast({
            title: 'Trial Iniciado',
            description: 'Seu período de avaliação de 3 dias foi iniciado com sucesso!',
          })
          await loadLicenseStatus()
        } else {
          setError(result.error || 'Erro ao iniciar trial')
        }
      }
    } catch (error) {
      setError('Erro ao iniciar período de avaliação')
      console.error('Error starting trial:', error)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleActivateLicense = async () => {
    try {
      setIsProcessing(true)
      setError('')
      
      if (window.electronAPI?.license) {
        // Open SaaS dashboard for license management
        await window.electronAPI.license.openSaaSDashboard()
        
        // Aguarda um tempo e verifica se a licença foi ativada
        setTimeout(async () => {
          await loadLicenseStatus()
          setIsProcessing(false)
        }, 5000)
      }
    } catch (error) {
      setError('Erro ao abrir painel de licenças')
      console.error('Error opening SaaS dashboard:', error)
      setIsProcessing(false)
    }
  }

  const handleDeactivateLicense = async () => {
    if (!window.confirm('Tem certeza que deseja desativar a licença? Isso removerá o acesso a todas as funcionalidades premium.')) {
      return
    }

    try {
      setIsProcessing(true)
      
      if (window.electronAPI?.license) {
        await window.electronAPI.license.deactivate()
        
        toast({
          title: 'Licença Desativada',
          description: 'A licença foi removida deste dispositivo.',
        })
        
        await loadLicenseStatus()
      }
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Não foi possível desativar a licença',
        variant: 'destructive'
      })
      console.error('Error deactivating license:', error)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleRefreshStatus = async () => {
    try {
      setIsProcessing(true)
      
      if (window.electronAPI?.license) {
        await window.electronAPI.license.validateLicense()
        await loadLicenseStatus()
        
        toast({
          title: 'Status Atualizado',
          description: 'Status da licença foi atualizado com sucesso.',
        })
      }
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Não foi possível atualizar o status da licença',
        variant: 'destructive'
      })
      console.error('Error refreshing license status:', error)
    } finally {
      setIsProcessing(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case 'trial':
        return <Clock className="h-5 w-5 text-blue-600" />
      case 'expired':
        return <AlertCircle className="h-5 w-5 text-red-600" />
      default:
        return <AlertCircle className="h-5 w-5 text-gray-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'trial':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'expired':
        return 'bg-red-100 text-red-800 border-red-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return 'Ativa'
      case 'trial':
        return 'Período de Avaliação'
      case 'expired':
        return 'Expirada'
      case 'inactive':
        return 'Inativa'
      default:
        return 'Desconhecido'
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onNavigateBack}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Detalhes da Licença</h1>
          <p className="text-muted-foreground">Gerencie sua licença e período de avaliação</p>
        </div>
      </div>

      {/* License Status Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Status da Licença
          </CardTitle>
          <CardDescription>
            Informações sobre sua licença atual e período de validade
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {licenseStatus ? (
            <div className="space-y-4">
              {/* Status Badge */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {getStatusIcon(licenseStatus.status)}
                  <div>
                    <div className="font-medium">{getStatusText(licenseStatus.status)}</div>
                    <div className="text-sm text-muted-foreground">
                      {licenseStatus.isTrialActive 
                        ? `${licenseStatus.trialDaysLeft} dia${licenseStatus.trialDaysLeft !== 1 ? 's' : ''} restantes`
                        : licenseStatus.expiresAt 
                          ? `Expira em ${new Date(licenseStatus.expiresAt).toLocaleDateString('pt-BR')}`
                          : 'Status indefinido'
                      }
                    </div>
                  </div>
                </div>
                <Badge className={getStatusColor(licenseStatus.status)}>
                  {getStatusText(licenseStatus.status)}
                </Badge>
              </div>

              {/* Trial Progress */}
              {licenseStatus.isTrialActive && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progresso do Trial</span>
                    <span>{licenseStatus.trialDaysLeft}/3 dias</span>
                  </div>
                  <Progress value={(licenseStatus.trialDaysLeft / 3) * 100} className="h-2" />
                  
                  {licenseStatus.trialDaysLeft <= 1 && (
                    <div className="flex items-center gap-2 p-3 bg-orange-50 rounded-lg border border-orange-200">
                      <AlertCircle className="h-4 w-4 text-orange-600" />
                      <span className="text-sm text-orange-700">
                        Seu período de avaliação expira em breve. Ative uma licença para continuar.
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Features */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Recursos Disponíveis:</label>
                <div className="flex flex-wrap gap-2">
                  {licenseStatus.features.map((feature) => (
                    <Badge key={feature} variant="secondary" className="capitalize">
                      {feature === 'basic' ? 'Básico' : feature}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Nenhuma licença encontrada</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Device Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            Informações do Dispositivo
          </CardTitle>
          <CardDescription>
            ID único deste dispositivo para ativação de licença
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <div className="space-y-2">
            <label className="text-sm font-medium">Device ID:</label>
            <div className="flex items-center gap-2 p-2 bg-muted rounded font-mono text-sm">
              {deviceId || 'Carregando...'}
              {deviceId && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    navigator.clipboard.writeText(deviceId)
                    toast({ title: 'Copiado!', description: 'Device ID copiado para a área de transferência' })
                  }}
                >
                  Copiar
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        {!licenseStatus?.licensed && (
          <>
            <Button onClick={() => setActivationDialogOpen(true)} disabled={isProcessing}>
              <Key className="mr-2 h-4 w-4" />
              Ativar Licença
            </Button>
            
            {!licenseStatus?.isTrialActive && (
              <Button variant="outline" onClick={handleStartTrial} disabled={isProcessing}>
                <Clock className="mr-2 h-4 w-4" />
                Iniciar Trial
              </Button>
            )}
          </>
        )}
        
        <Button variant="outline" onClick={handleRefreshStatus} disabled={isProcessing}>
          <Globe className="mr-2 h-4 w-4" />
          Atualizar Status
        </Button>
        
        {licenseStatus?.licensed && !licenseStatus.isTrialActive && (
          <Button variant="destructive" onClick={handleDeactivateLicense} disabled={isProcessing}>
            <Trash2 className="mr-2 h-4 w-4" />
            Desativar Licença
          </Button>
        )}
      </div>

      {/* License Activation Dialog */}
      <LicenseActivationDialog
        open={activationDialogOpen}
        onClose={() => setActivationDialogOpen(false)}
        licenseStatus={licenseStatus}
        onStartTrial={handleStartTrial}
        onActivateLicense={handleActivateLicense}
        isLoading={isProcessing}
        error={error}
      />
    </div>
  )
}