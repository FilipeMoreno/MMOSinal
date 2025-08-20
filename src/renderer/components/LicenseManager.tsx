import React from 'react'
import { Key, Shield, CheckCircle, AlertCircle, Clock, User, Building, Calendar, Download, Info } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Badge } from './ui/badge'
import { useToast } from '../hooks/useToast'

interface LicenseManagerProps {
  onLicenseChanged?: () => void
  onViewDetails?: () => void
}

export function LicenseManager({ onLicenseChanged, onViewDetails }: LicenseManagerProps) {
  const { toast } = useToast()
  const [licenseStatus, setLicenseStatus] = React.useState<any>(null)
  const [licenseInfo, setLicenseInfo] = React.useState<any>(null)
  const [trialInfo, setTrialInfo] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(true)
  const [activating, setActivating] = React.useState(false)
  const [deactivating, setDeactivating] = React.useState(false)
  const [licenseKey, setLicenseKey] = React.useState('')
  const [customerInfo, setCustomerInfo] = React.useState({
    name: '',
    email: '',
    company: ''
  })

  const loadLicenseInfo = async () => {
    if (!window.electronAPI?.license) return
    
    try {
      setLoading(true)
      const [status, info, trial] = await Promise.all([
        window.electronAPI.license.getStatus(),
        window.electronAPI.license.getInfo(),
        window.electronAPI.license.getTrialInfo()
      ])
      
      setLicenseStatus(status)
      setLicenseInfo(info)
      setTrialInfo(trial)
    } catch (error) {
      console.error('Error loading license info:', error)
    } finally {
      setLoading(false)
    }
  }

  React.useEffect(() => {
    loadLicenseInfo()
  }, [])

  const handleActivateLicense = async () => {
    if (!licenseKey.trim() || !customerInfo.name.trim() || !customerInfo.email.trim()) {
      toast({
        title: 'Campos obrigatórios',
        description: 'Preencha a chave de licença, nome e email',
        variant: 'destructive'
      })
      return
    }

    try {
      setActivating(true)
      const result = await window.electronAPI.license.activate(licenseKey, customerInfo)
      
      if (result.success) {
        toast({
          title: 'Licença ativada',
          description: 'Licença ativada com sucesso!'
        })
        setLicenseKey('')
        setCustomerInfo({ name: '', email: '', company: '' })
        await loadLicenseInfo()
        onLicenseChanged?.()
      } else {
        toast({
          title: 'Erro na ativação',
          description: result.error || 'Erro desconhecido',
          variant: 'destructive'
        })
      }
    } catch (error) {
      console.error('Error activating license:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao ativar licença',
        variant: 'destructive'
      })
    } finally {
      setActivating(false)
    }
  }

  const handleDeactivateLicense = async () => {
    try {
      setDeactivating(true)
      const result = await window.electronAPI.license.deactivate()
      
      if (result.success) {
        toast({
          title: 'Licença desativada',
          description: 'Licença desativada com sucesso'
        })
        await loadLicenseInfo()
        onLicenseChanged?.()
      } else {
        toast({
          title: 'Erro na desativação',
          description: result.error || 'Erro desconhecido',
          variant: 'destructive'
        })
      }
    } catch (error) {
      console.error('Error deactivating license:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao desativar licença',
        variant: 'destructive'
      })
    } finally {
      setDeactivating(false)
    }
  }

  const generateReport = async () => {
    try {
      const report = await window.electronAPI.license.generateReport()
      
      // Create and download report
      const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `license-report-${new Date().toISOString().split('T')[0]}.json`
      a.click()
      URL.revokeObjectURL(url)
      
      toast({
        title: 'Relatório gerado',
        description: 'Relatório de licença baixado com sucesso'
      })
    } catch (error) {
      console.error('Error generating report:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao gerar relatório',
        variant: 'destructive'
      })
    }
  }

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('pt-BR')
    } catch {
      return 'Data inválida'
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">Carregando informações da licença...</div>
          </CardContent>
        </Card>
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
            Status da Licença
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {licenseStatus?.licensed ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <AlertCircle className="h-5 w-5 text-orange-600" />
              )}
              <span className="font-medium">
                {licenseStatus?.licensed ? 'Licenciado' : 'Período de Demonstração'}
              </span>
            </div>
            
            <Badge variant={licenseStatus?.licensed ? 'default' : 'secondary'}>
              {licenseStatus?.licensed ? 'ATIVO' : 'TRIAL'}
            </Badge>
          </div>

          {/* Trial Info */}
          {!licenseStatus?.licensed && trialInfo && (
            <div className={`p-4 rounded-lg border ${
              trialInfo.isExpired 
                ? trialInfo.isInGracePeriod 
                  ? 'bg-red-50 border-red-200' 
                  : 'bg-gray-50 border-gray-200'
                : trialInfo.remainingDays <= 3 
                  ? 'bg-yellow-50 border-yellow-200'
                  : 'bg-orange-50 border-orange-200'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <Clock className={`h-4 w-4 ${
                  trialInfo.isExpired 
                    ? trialInfo.isInGracePeriod 
                      ? 'text-red-600' 
                      : 'text-gray-600'
                    : trialInfo.remainingDays <= 3 
                      ? 'text-yellow-600'
                      : 'text-orange-600'
                }`} />
                <span className={`font-medium ${
                  trialInfo.isExpired 
                    ? trialInfo.isInGracePeriod 
                      ? 'text-red-800' 
                      : 'text-gray-800'
                    : trialInfo.remainingDays <= 3 
                      ? 'text-yellow-800'
                      : 'text-orange-800'
                }`}>
                  {trialInfo.isExpired 
                    ? trialInfo.isInGracePeriod 
                      ? 'Período de Graça'
                      : 'Trial Expirado' 
                    : 'Período de Demonstração'
                  }
                </span>
              </div>
              <div className={`text-sm ${
                trialInfo.isExpired 
                  ? trialInfo.isInGracePeriod 
                    ? 'text-red-700' 
                    : 'text-gray-700'
                  : trialInfo.remainingDays <= 3 
                    ? 'text-yellow-700'
                    : 'text-orange-700'
              }`}>
                {trialInfo.isExpired ? (
                  trialInfo.isInGracePeriod ? (
                    <p>Graça restante: <span className="font-medium">{trialInfo.gracePeriodDays - (trialInfo.daysUsed - trialInfo.maxDays)} dias</span></p>
                  ) : (
                    <p className="font-medium">Trial expirado. Ative uma licença para continuar usando o sistema.</p>
                  )
                ) : (
                  <>
                    <p>Dias restantes: <span className="font-medium">{trialInfo.remainingDays}</span> de {trialInfo.maxDays}</p>
                    <p>Iniciado em: {formatDate(new Date(trialInfo.startDate).toISOString())}</p>
                    {trialInfo.remainingDays <= 3 && (
                      <p className="font-medium mt-1">⚠️ Trial expirando em breve! Ative sua licença.</p>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* License Info */}
          {licenseStatus?.licensed && licenseInfo?.licenseInfo && (
            <div className="space-y-3">
              <hr className="border-border" />
              
              {/* Online/Offline Status */}
              <div className="flex items-center justify-between">
                <Badge variant={licenseInfo.licenseInfo.isOnlineActivated ? 'default' : 'secondary'}>
                  {licenseInfo.licenseInfo.isOnlineActivated ? '🌐 Online' : '📱 Offline'}
                </Badge>
                {licenseInfo.licenseInfo.lastVerification && (
                  <span className="text-xs text-muted-foreground">
                    Última verificação: {formatDate(licenseInfo.licenseInfo.lastVerification)}
                  </span>
                )}
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span>Nome: {licenseInfo.licenseInfo.customerInfo?.name || 'N/A'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Building className="h-4 w-4 text-muted-foreground" />
                  <span>Empresa: {licenseInfo.licenseInfo.customerInfo?.company || 'N/A'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>Ativação: {formatDate(licenseInfo.licenseInfo.activationDate)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Key className="h-4 w-4 text-muted-foreground" />
                  <span>Tipo: {licenseInfo.licenseInfo.type}</span>
                </div>
              </div>
              
              {/* Expiry Info */}
              {licenseInfo.licenseInfo.expiryDate && (
                <div className="flex items-center gap-2 text-sm">
                  <AlertCircle className="h-4 w-4 text-muted-foreground" />
                  <span>Expira em: {formatDate(licenseInfo.licenseInfo.expiryDate)}</span>
                </div>
              )}
              
              {/* Activations Info */}
              {licenseInfo.licenseInfo.maxActivations && (
                <div className="flex items-center gap-2 text-sm">
                  <Shield className="h-4 w-4 text-muted-foreground" />
                  <span>Ativações: {licenseInfo.licenseInfo.currentActivations || 1} / {licenseInfo.licenseInfo.maxActivations}</span>
                </div>
              )}
              
              {/* Features */}
              <div className="space-y-2">
                <span className="text-sm font-medium">Funcionalidades:</span>
                <div className="flex flex-wrap gap-1">
                  {licenseInfo.licenseInfo.features?.map((feature: string) => (
                    <Badge key={feature} variant="outline" className="text-xs">
                      {feature.replace('_', ' ')}
                    </Badge>
                  )) || []}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* License Activation Card */}
      {(!licenseStatus?.licensed || (trialInfo?.isExpired && !trialInfo?.isInGracePeriod)) && (
        <Card className={trialInfo?.isExpired && !trialInfo?.isInGracePeriod ? 'border-red-200' : 'border-border'}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              Ativar Licença
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="licenseKey">Chave de Licença</Label>
              <Input
                id="licenseKey"
                placeholder="Insira sua chave de licença"
                value={licenseKey}
                onChange={(e) => setLicenseKey(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="customerName">Nome *</Label>
                <Input
                  id="customerName"
                  placeholder="Seu nome"
                  value={customerInfo.name}
                  onChange={(e) => setCustomerInfo(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="customerEmail">Email *</Label>
                <Input
                  id="customerEmail"
                  type="email"
                  placeholder="seu@email.com"
                  value={customerInfo.email}
                  onChange={(e) => setCustomerInfo(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="customerCompany">Empresa (opcional)</Label>
              <Input
                id="customerCompany"
                placeholder="Nome da empresa"
                value={customerInfo.company}
                onChange={(e) => setCustomerInfo(prev => ({ ...prev, company: e.target.value }))}
              />
            </div>

            <Button 
              onClick={handleActivateLicense}
              disabled={activating}
              className="w-full"
            >
              {activating ? 'Ativando...' : 'Ativar Licença'}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* License Management */}
      {licenseStatus?.licensed && (
        <Card>
          <CardHeader>
            <CardTitle>Gerenciar Licença</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-3">
              {onViewDetails && (
                <Button 
                  variant="outline"
                  onClick={onViewDetails}
                  className="flex items-center gap-2"
                >
                  <Info className="h-4 w-4" />
                  Ver Detalhes
                </Button>
              )}
              
              <Button 
                variant="outline"
                onClick={generateReport}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Gerar Relatório
              </Button>
              
              <Button 
                variant="destructive"
                onClick={handleDeactivateLicense}
                disabled={deactivating}
                className="flex items-center gap-2"
              >
                <AlertCircle className="h-4 w-4" />
                {deactivating ? 'Desativando...' : 'Desativar Licença'}
              </Button>
            </div>
            
            <p className="text-sm text-muted-foreground">
              <strong>Nota:</strong> Desativar a licença retornará o sistema ao modo de demonstração.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Help Card */}
      <Card>
        <CardHeader>
          <CardTitle>Suporte</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground space-y-2">
            <p>
              <strong>Precisa de ajuda?</strong> Entre em contato com nosso suporte técnico.
            </p>
            <p>
              Email: suporte@mmosinal.com.br
            </p>
            <p>
              Tenha em mãos as informações da sua licença para um atendimento mais rápido.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}