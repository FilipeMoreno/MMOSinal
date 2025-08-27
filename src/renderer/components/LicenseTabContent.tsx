import React, { useState, useEffect } from 'react'
import { Shield, UserPlus, Loader2, CheckCircle, AlertTriangle } from 'lucide-react'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { LoginLicenseDialog } from './LoginLicenseDialog'
import { useToast } from '../hooks/useToast'

interface LicenseStatus {
  licensed: boolean
  isTrialActive: boolean
  trialDaysLeft: number
  expiresAt?: string
  features: string[]
  status: 'active' | 'expired' | 'trial' | 'inactive'
  needsActivation: boolean
}

export function LicenseTabContent() {
  const [licenseStatus, setLicenseStatus] = useState<LicenseStatus | null>(null)
  const [deviceId, setDeviceId] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [showLoginDialog, setShowLoginDialog] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    loadLicenseData()
  }, [])

  const loadLicenseData = async () => {
    setLoading(true)
    try {
      const [status, deviceIdResult] = await Promise.all([
        window.electronAPI?.license?.getStatus(),
        window.electronAPI?.license?.getDeviceId()
      ])
      
      setLicenseStatus(status || null)
      setDeviceId(deviceIdResult || '')
    } catch (error) {
      console.error('Error loading license data:', error)
      toast({
        title: "Erro",
        description: "Erro ao carregar dados da licença",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleStartTrial = async () => {
    setLoading(true)
    try {
      const result = await window.electronAPI?.license?.startTrial()
      
      if (result?.success) {
        await loadLicenseData()
        toast({
          title: "Trial Iniciado",
          description: "Período de avaliação de 30 dias iniciado com sucesso",
          variant: "success"
        })
      } else {
        toast({
          title: "Erro",
          description: result?.error || "Erro ao iniciar trial",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error('Error starting trial:', error)
      toast({
        title: "Erro",
        description: "Erro de conexão ao iniciar trial",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleLicenseActivated = async () => {
    await loadLicenseData()
    toast({
      title: "Licença Ativada",
      description: "Sua licença foi ativada com sucesso!",
      variant: "success"
    })
  }

  const getStatusIcon = () => {
    if (!licenseStatus) return <AlertTriangle className="h-5 w-5 text-gray-500" />
    
    switch (licenseStatus.status) {
      case 'active':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'trial':
        return <Shield className="h-5 w-5 text-blue-500" />
      case 'expired':
        return <AlertTriangle className="h-5 w-5 text-red-500" />
      default:
        return <AlertTriangle className="h-5 w-5 text-gray-500" />
    }
  }

  const getStatusText = () => {
    if (!licenseStatus) return "Sem licença"
    
    switch (licenseStatus.status) {
      case 'active':
        return "Ativa"
      case 'trial':
        return `Trial (${licenseStatus.trialDaysLeft} dias restantes)`
      case 'expired':
        return "Expirada"
      default:
        return "Inativa"
    }
  }

  const getStatusDescription = () => {
    if (!licenseStatus) {
      return "Nenhuma licença ativa. Faça login para ativar uma licença ou inicie um período de avaliação."
    }
    
    switch (licenseStatus.status) {
      case 'active':
        return `Licença válida até ${licenseStatus.expiresAt ? new Date(licenseStatus.expiresAt).toLocaleDateString('pt-BR') : 'indefinida'}`
      case 'trial':
        return `Período de avaliação: ${licenseStatus.trialDaysLeft} dias restantes`
      case 'expired':
        return "Licença expirada. Faça login para renovar ou ativar uma nova licença."
      default:
        return "Licença inativa. Entre em contato com o suporte."
    }
  }

  const formatDeviceId = (id: string) => {
    return id.match(/.{1,4}/g)?.join('-') || id
  }

  if (loading && !licenseStatus) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Carregando informações da licença...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* License Status Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Licença e Ativação
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Status Overview */}
          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div className="flex items-center gap-3">
              {getStatusIcon()}
              <div>
                <div className="font-medium">Status da Licença: {getStatusText()}</div>
                <div className="text-sm text-muted-foreground">
                  {getStatusDescription()}
                </div>
              </div>
            </div>
          </div>

          {/* Device Information */}
          <div className="space-y-3">
            <h4 className="font-medium">Informações do Dispositivo</h4>
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">ID do Dispositivo:</span>
                <code className="text-xs font-mono bg-background px-2 py-1 rounded">
                  {formatDeviceId(deviceId)}
                </code>
              </div>
            </div>
          </div>

          {/* Features */}
          {licenseStatus && licenseStatus.features.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-medium">Funcionalidades Incluídas</h4>
              <div className="flex flex-wrap gap-2">
                {licenseStatus.features.map((feature, index) => (
                  <div key={index} className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                    {feature === 'basic' ? 'Funcionalidades Básicas' : 
                     feature === 'cloud_backup' ? 'Backup na Nuvem' :
                     feature === 'premium' ? 'Funcionalidades Premium' : feature}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="space-y-3">
            <h4 className="font-medium">Ações</h4>
            <div className="flex flex-col gap-2">
              {!licenseStatus || licenseStatus.needsActivation ? (
                <>
                  <Button 
                    onClick={() => setShowLoginDialog(true)} 
                    className="w-full"
                    disabled={loading}
                  >
                    <UserPlus className="mr-2 h-4 w-4" />
                    Login e Ativar Licença
                  </Button>
                  
                  <div className="text-center text-sm text-muted-foreground">ou</div>
                  
                  <Button 
                    variant="outline"
                    onClick={handleStartTrial}
                    disabled={loading}
                    className="w-full"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Iniciando...
                      </>
                    ) : (
                      <>
                        <Shield className="mr-2 h-4 w-4" />
                        Iniciar Período de Avaliação (30 dias)
                      </>
                    )}
                  </Button>
                </>
              ) : (
                <>
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-center">
                    <CheckCircle className="h-6 w-6 text-green-600 mx-auto mb-2" />
                    <div className="font-medium text-green-800">
                      Licença {licenseStatus.status === 'trial' ? 'Trial' : 'Premium'} Ativa
                    </div>
                    <div className="text-sm text-green-600">
                      {licenseStatus.status === 'trial' 
                        ? `${licenseStatus.trialDaysLeft} dias restantes no período de avaliação`
                        : 'Todas as funcionalidades estão disponíveis'
                      }
                    </div>
                  </div>

                  {/* Always show upgrade option */}
                  <Button 
                    onClick={() => setShowLoginDialog(true)} 
                    className="w-full mt-3"
                    disabled={loading}
                    variant={licenseStatus.status === 'trial' ? 'default' : 'outline'}
                  >
                    <UserPlus className="mr-2 h-4 w-4" />
                    {licenseStatus.status === 'trial' 
                      ? 'Fazer Upgrade para Licença Completa'
                      : 'Gerenciar Licença / Fazer Upgrade'
                    }
                  </Button>

                  {licenseStatus.status === 'trial' && (
                    <p className="text-xs text-muted-foreground text-center mt-2">
                      Converta seu trial em uma licença completa e tenha acesso permanente
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Login Dialog */}
      <LoginLicenseDialog
        isOpen={showLoginDialog}
        onClose={() => setShowLoginDialog(false)}
        onLicenseActivated={handleLicenseActivated}
      />
    </div>
  )
}