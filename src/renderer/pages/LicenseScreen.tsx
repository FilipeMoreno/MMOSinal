import React, { useState, useEffect } from 'react'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
import { Label } from '../components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import { Badge } from '../components/ui/badge'
import { useToast } from '../hooks/useToast'
import { 
  Key, 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  User, 
  Building, 
  Mail, 
  Monitor,
  Calendar,
  Shield,
  Star,
  Zap,
  Crown,
  Info
} from 'lucide-react'

interface LicenseScreenProps {
  onLicenseActivated: () => void
}

interface LicenseInfo {
  key: string
  type: 'trial' | 'standard' | 'professional' | 'enterprise'
  expiryDate?: string
  activationDate: string
  hardwareId?: string
  maxActivations?: number
  currentActivations?: number
  features: string[]
  customerInfo?: {
    name: string
    email: string
    company?: string
  }
}

interface TrialInfo {
  startDate: string
  daysUsed: number
  maxDays: number
  isExpired: boolean
}

export function LicenseScreen({ onLicenseActivated }: LicenseScreenProps) {
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState<'activate' | 'status' | 'trial'>('activate')
  
  // Activation state
  const [licenseKey, setLicenseKey] = useState<string>('')
  const [customerName, setCustomerName] = useState<string>('')
  const [customerEmail, setCustomerEmail] = useState<string>('')
  const [customerCompany, setCustomerCompany] = useState<string>('')
  const [isActivating, setIsActivating] = useState<boolean>(false)
  
  // Status state
  const [licenseInfo, setLicenseInfo] = useState<LicenseInfo | null>(null)
  const [trialInfo, setTrialInfo] = useState<TrialInfo | null>(null)
  const [licenseStatus, setLicenseStatus] = useState<any>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  useEffect(() => {
    loadLicenseInfo()
  }, [])

  const loadLicenseInfo = async () => {
    setIsLoading(true)
    try {
      const [info, status, trial] = await Promise.all([
        window.electronAPI.license.getInfo(),
        window.electronAPI.license.getStatus(),
        window.electronAPI.license.getTrialInfo()
      ])
      
      setLicenseInfo(info.licenseInfo)
      setLicenseStatus(status)
      setTrialInfo(trial)
      
      // Se tem licença válida (não trial), mostra o status
      if (info.licenseInfo && info.licenseInfo.type !== 'trial') {
        setActiveTab('status')
      } else if (info.licenseInfo && info.licenseInfo.type === 'trial') {
        setActiveTab('trial')
      } else if (trial && !trial.isExpired) {
        setActiveTab('trial')
      } else {
        setActiveTab('activate')
      }
      
    } catch (error) {
      console.error('Error loading license info:', error)
      toast({
        title: "Erro",
        description: "Erro ao carregar informações da licença",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleActivateLicense = async () => {
    if (!licenseKey.trim()) {
      toast({
        title: "Campo obrigatório",
        description: "Por favor, insira uma chave de licença",
        variant: "destructive",
      })
      return
    }

    setIsActivating(true)

    try {
      const customerInfo = customerName.trim() || customerEmail.trim() ? {
        name: customerName.trim(),
        email: customerEmail.trim(),
        company: customerCompany.trim() || undefined
      } : undefined

      const result = await window.electronAPI.license.activate(licenseKey.trim(), customerInfo)
      
      if (result.success) {
        toast({
          title: "Licença ativada!",
          description: `Licença ${result.licenseInfo?.type} ativada com sucesso`,
          variant: "success",
        })
        
        onLicenseActivated()
        
      } else {
        toast({
          title: "Erro na ativação",
          description: result.error || "Chave de licença inválida",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error('Error activating license:', error)
      toast({
        title: "Erro interno",
        description: error.message || "Erro ao ativar licença",
        variant: "destructive",
      })
    } finally {
      setIsActivating(false)
    }
  }

  const handleDeactivateLicense = async () => {
    try {
      const result = await window.electronAPI.license.deactivate()
      
      if (result.success) {
        toast({
          title: "Licença desativada",
          description: "Licença desativada com sucesso",
          variant: "success",
        })
        
        await loadLicenseInfo()
        setActiveTab('activate')
      } else {
        toast({
          title: "Erro",
          description: result.error || "Erro ao desativar licença",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error('Error deactivating license:', error)
      toast({
        title: "Erro interno",
        description: error.message || "Erro ao desativar licença",
        variant: "destructive",
      })
    }
  }

  const getLicenseTypeIcon = (type: string) => {
    switch (type) {
      case 'trial': return <Clock className="h-5 w-5 text-orange-600" />
      case 'standard': return <Zap className="h-5 w-5 text-blue-600" />
      case 'professional': return <Star className="h-5 w-5 text-purple-600" />
      case 'enterprise': return <Crown className="h-5 w-5 text-yellow-600" />
      default: return <Key className="h-5 w-5 text-gray-600" />
    }
  }

  const getLicenseTypeColor = (type: string) => {
    switch (type) {
      case 'trial': return 'bg-orange-100 text-orange-800 border-orange-200'
      case 'standard': return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'professional': return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'enterprise': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const formatFeatureName = (feature: string) => {
    const featureNames: Record<string, string> = {
      'basic_audio': 'Áudio Básico',
      'full_audio': 'Áudio Completo',
      'basic_scheduling': 'Agendamento Básico',
      'advanced_scheduling': 'Agendamento Avançado',
      'limited_folders': 'Pastas Limitadas',
      'unlimited_folders': 'Pastas Ilimitadas',
      'backup_restore': 'Backup & Restauração',
      'auto_updates': 'Atualizações Automáticas',
      'priority_support': 'Suporte Prioritário',
      'network_sync': 'Sincronização em Rede',
      'multi_campus': 'Multi Campus',
      'api_access': 'Acesso à API',
      'white_label': 'White Label'
    }
    return featureNames[feature] || feature
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando informações da licença...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold flex items-center justify-center gap-2">
            <Shield className="h-8 w-8 text-primary" />
            Gerenciamento de Licença MMOSinal
          </h1>
          <p className="text-muted-foreground mt-2">
            Gerencie sua licença, visualize funcionalidades e informações do trial.
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="activate" className="flex items-center gap-2">
              <Key className="h-4 w-4" />
              Ativar Licença
            </TabsTrigger>
            <TabsTrigger value="status" disabled={!licenseInfo} className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              Status da Licença
            </TabsTrigger>
            <TabsTrigger value="trial" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Período Trial
            </TabsTrigger>
          </TabsList>

          {/* Aba Ativação */}
          <TabsContent value="activate" className="mt-6 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Key className="h-5 w-5" />
                  Ativar Nova Licença
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="licenseKey">Chave de Licença *</Label>
                    <Input
                      id="licenseKey"
                      value={licenseKey}
                      onChange={(e) => setLicenseKey(e.target.value.toUpperCase())}
                      placeholder="STD-MMO-2024-A1B2C3"
                      disabled={isActivating}
                      className="font-mono"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customerName">Nome do Cliente</Label>
                    <Input
                      id="customerName"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="João Silva"
                      disabled={isActivating}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="customerEmail">Email</Label>
                    <Input
                      id="customerEmail"
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="joao@escola.com"
                      disabled={isActivating}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customerCompany">Instituição</Label>
                    <Input
                      id="customerCompany"
                      value={customerCompany}
                      onChange={(e) => setCustomerCompany(e.target.value)}
                      placeholder="Escola Municipal"
                      disabled={isActivating}
                    />
                  </div>
                </div>

                <div className="pt-4">
                  <Button 
                    onClick={handleActivateLicense} 
                    disabled={isActivating}
                    className="w-full md:w-auto"
                  >
                    {isActivating ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Ativando...
                      </>
                    ) : (
                      <>
                        <Key className="h-4 w-4 mr-2" />
                        Ativar Licença
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Info className="h-5 w-5" />
                  Tipos de Licença Disponíveis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 border rounded-lg bg-orange-50 border-orange-200">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="h-5 w-5 text-orange-600" />
                      <h4 className="font-semibold text-orange-800">Trial</h4>
                    </div>
                    <p className="text-sm text-orange-700">15 dias grátis</p>
                    <ul className="text-xs text-orange-600 mt-2 space-y-1">
                      <li>• Funcionalidades básicas</li>
                      <li>• Pastas limitadas</li>
                    </ul>
                  </div>

                  <div className="p-4 border rounded-lg bg-blue-50 border-blue-200">
                    <div className="flex items-center gap-2 mb-2">
                      <Zap className="h-5 w-5 text-blue-600" />
                      <h4 className="font-semibold text-blue-800">Standard</h4>
                    </div>
                    <p className="text-sm text-blue-700">1 ano • 2 ativações</p>
                    <ul className="text-xs text-blue-600 mt-2 space-y-1">
                      <li>• Recursos completos</li>
                      <li>• Backup automático</li>
                    </ul>
                  </div>

                  <div className="p-4 border rounded-lg bg-purple-50 border-purple-200">
                    <div className="flex items-center gap-2 mb-2">
                      <Star className="h-5 w-5 text-purple-600" />
                      <h4 className="font-semibold text-purple-800">Professional</h4>
                    </div>
                    <p className="text-sm text-purple-700">2 anos • 5 ativações</p>
                    <ul className="text-xs text-purple-600 mt-2 space-y-1">
                      <li>• Suporte prioritário</li>
                      <li>• Sincronização rede</li>
                    </ul>
                  </div>

                  <div className="p-4 border rounded-lg bg-yellow-50 border-yellow-200">
                    <div className="flex items-center gap-2 mb-2">
                      <Crown className="h-5 w-5 text-yellow-600" />
                      <h4 className="font-semibold text-yellow-800">Enterprise</h4>
                    </div>
                    <p className="text-sm text-yellow-700">Permanente • 50 ativações</p>
                    <ul className="text-xs text-yellow-600 mt-2 space-y-1">
                      <li>• Multi campus</li>
                      <li>• API e White Label</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba Status da Licença */}
          <TabsContent value="status" className="mt-6 space-y-6">
            {licenseInfo ? (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getLicenseTypeIcon(licenseInfo.type)}
                        Licença Ativa
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          ATIVA
                        </Badge>
                        <Badge className={getLicenseTypeColor(licenseInfo.type)}>
                          {licenseInfo.type.toUpperCase()}
                        </Badge>
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <Key className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium">Chave:</span>
                          <code className="text-sm bg-muted px-2 py-1 rounded">
                            {licenseInfo.key}
                          </code>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium">Ativada em:</span>
                          <span className="text-sm">
                            {new Date(licenseInfo.activationDate).toLocaleDateString('pt-BR')}
                          </span>
                        </div>

                        {licenseInfo.expiryDate && (
                          <div className="flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm font-medium">Expira em:</span>
                            <span className="text-sm">
                              {new Date(licenseInfo.expiryDate).toLocaleDateString('pt-BR')}
                            </span>
                          </div>
                        )}

                        {licenseStatus?.daysRemaining && (
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm font-medium">Dias restantes:</span>
                            <Badge variant="outline">
                              {licenseStatus.daysRemaining} dias
                            </Badge>
                          </div>
                        )}
                      </div>

                      <div className="space-y-3">
                        {licenseInfo.customerInfo && (
                          <>
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm font-medium">Cliente:</span>
                              <span className="text-sm">{licenseInfo.customerInfo.name}</span>
                            </div>
                            
                            {licenseInfo.customerInfo.email && (
                              <div className="flex items-center gap-2">
                                <Mail className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm font-medium">Email:</span>
                                <span className="text-sm">{licenseInfo.customerInfo.email}</span>
                              </div>
                            )}

                            {licenseInfo.customerInfo.company && (
                              <div className="flex items-center gap-2">
                                <Building className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm font-medium">Instituição:</span>
                                <span className="text-sm">{licenseInfo.customerInfo.company}</span>
                              </div>
                            )}
                          </>
                        )}

                        {licenseInfo.hardwareId && (
                          <div className="flex items-center gap-2">
                            <Monitor className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm font-medium">Hardware ID:</span>
                            <code className="text-xs bg-muted px-2 py-1 rounded">
                              {licenseInfo.hardwareId}
                            </code>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-4 border-t">
                      <h4 className="text-sm font-medium mb-3">Funcionalidades Disponíveis:</h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {licenseInfo.features.map((feature) => (
                          <Badge key={feature} variant="secondary" className="justify-start">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            {formatFeatureName(feature)}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 border-t">
                      <Button 
                        variant="destructive" 
                        onClick={handleDeactivateLicense}
                        className="w-full md:w-auto"
                      >
                        Desativar Licença
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Nenhuma licença ativada</h3>
                  <p className="text-muted-foreground mb-4">
                    Ative uma licença para acessar todas as funcionalidades do MMOSinal
                  </p>
                  <Button onClick={() => setActiveTab('activate')}>
                    <Key className="h-4 w-4 mr-2" />
                    Ativar Licença
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Aba Trial */}
          <TabsContent value="trial" className="mt-6 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-orange-600" />
                  Período de Demonstração
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                {trialInfo ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                      <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                        <div className="text-2xl font-bold text-orange-600">
                          {trialInfo.daysUsed}
                        </div>
                        <div className="text-sm text-orange-700">Dias Usados</div>
                      </div>
                      <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="text-2xl font-bold text-blue-600">
                          {Math.max(0, trialInfo.maxDays - trialInfo.daysUsed)}
                        </div>
                        <div className="text-sm text-blue-700">Dias Restantes</div>
                      </div>
                      <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <div className="text-2xl font-bold text-green-600">
                          {trialInfo.maxDays}
                        </div>
                        <div className="text-sm text-green-700">Total de Dias</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Progresso do Trial</span>
                        <span>{Math.round((trialInfo.daysUsed / trialInfo.maxDays) * 100)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full transition-all duration-300 ${
                            trialInfo.isExpired 
                              ? 'bg-red-600' 
                              : trialInfo.daysUsed / trialInfo.maxDays > 0.8 
                                ? 'bg-orange-600' 
                                : 'bg-blue-600'
                          }`}
                          style={{ width: `${Math.min(100, (trialInfo.daysUsed / trialInfo.maxDays) * 100)}%` }}
                        />
                      </div>
                    </div>

                    {trialInfo.isExpired ? (
                      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-center gap-2 text-red-700 mb-2">
                          <AlertCircle className="h-5 w-5" />
                          <span className="font-medium">Trial Expirado</span>
                        </div>
                        <p className="text-sm text-red-600 mb-3">
                          Seu período de trial de {trialInfo.maxDays} dias expirou. 
                          Para continuar usando o MMOSinal, ative uma licença.
                        </p>
                        <Button onClick={() => setActiveTab('activate')}>
                          <Key className="h-4 w-4 mr-2" />
                          Ativar Licença
                        </Button>
                      </div>
                    ) : (
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-center gap-2 text-blue-700 mb-2">
                          <CheckCircle className="h-5 w-5" />
                          <span className="font-medium">Trial Ativo</span>
                        </div>
                        <p className="text-sm text-blue-600 mb-3">
                          Você ainda tem {Math.max(0, trialInfo.maxDays - trialInfo.daysUsed)} dias 
                          restantes no seu período de trial. Aproveite para testar todas as funcionalidades!
                        </p>
                        
                        <div className="mt-4">
                          <h4 className="text-sm font-medium text-blue-800 mb-2">
                            Funcionalidades disponíveis no Trial:
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                            <Badge variant="secondary">Áudio Básico</Badge>
                            <Badge variant="secondary">Agendamento Básico</Badge>
                            <Badge variant="secondary">Pastas Limitadas</Badge>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="text-center mt-6">
                      <p className="text-sm text-muted-foreground mb-2">
                        Trial iniciado em: {new Date(trialInfo.startDate).toLocaleDateString('pt-BR')}
                      </p>
                      <div className="flex justify-center gap-4">
                        <Button variant="outline" onClick={() => setActiveTab('activate')}>
                          Adquirir Licença
                        </Button>
                        {!trialInfo.isExpired && (
                          <Button onClick={onLicenseActivated}>
                            Continuar com Trial
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">
                      Informações do trial não disponíveis
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
