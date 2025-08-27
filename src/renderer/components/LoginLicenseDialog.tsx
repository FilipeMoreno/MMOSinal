import React, { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { 
  Shield, 
  Mail, 
  Lock, 
  User, 
  CreditCard,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Crown,
  Zap
} from 'lucide-react'

interface License {
  id: string
  key: string
  type: 'BASIC' | 'PREMIUM' | 'PRO'
  status: 'active' | 'expired' | 'suspended'
  expiresAt: string
  maxDevices: number
  activeDevices: number
  features: string[]
  planName: string
  description: string
}

interface LoginLicenseDialogProps {
  isOpen: boolean
  onClose: () => void
  onLicenseActivated: (licenseData: any) => void
}

export function LoginLicenseDialog({ isOpen, onClose, onLicenseActivated }: LoginLicenseDialogProps) {
  const [step, setStep] = useState<'login' | 'register' | 'licenses' | 'activating'>('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')
  const [success, setSuccess] = useState<string>('')

  // Form states
  const [loginForm, setLoginForm] = useState({
    email: '',
    password: ''
  })

  const [registerForm, setRegisterForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  })

  const [userSession, setUserSession] = useState<any>(null)
  const [availableLicenses, setAvailableLicenses] = useState<License[]>([])
  const [selectedLicense, setSelectedLicense] = useState<License | null>(null)


  const handleLogin = async () => {
    setLoading(true)
    setError('')

    try {
      // Call SaaS API for authentication
      const response = await window.electronAPI.fetch(`${await window.electronAPI.license.getSaasApiUrl()}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: loginForm.email,
          password: loginForm.password,
          source: 'desktop'
        })
      })

      if (!response.ok) {
        console.error('Login failed:', response.status, response.statusText, response.data)
        
        let errorMessage = 'Email ou senha incorretos'
        if (typeof response.data === 'object' && response.data?.message) {
          errorMessage = response.data.message
        } else if (typeof response.data === 'string' && response.data.includes('<!DOCTYPE')) {
          errorMessage = 'Serviço de autenticação indisponível. Verifique se o painel SaaS está rodando.'
        }
        
        throw new Error(errorMessage)
      }

      const data = response.data
      setUserSession(data.user)
      
      // Use licenses from login response
      if (data.availableLicenses && Array.isArray(data.availableLicenses)) {
        // Convert the license format from the API to our interface
        const formattedLicenses: License[] = data.availableLicenses
          .filter((license: any) => license && license.id && license.type) // Filter out invalid licenses
          .map((license: any) => ({
            id: license.id,
            key: `MM-${license.type}-${(license.id || '').slice(-8)}`, // Generate key format with fallback
            type: license.type,
            status: license.currentActivations < license.maxDevices ? 'active' : 'active', // Assume active if from login
            expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // Default 1 year from now
            maxDevices: license.maxDevices || 1,
            activeDevices: license.currentActivations || 0,
            features: license.features || [],
            planName: license.name || 'Licença',
            description: license.description || 'Licença disponível'
          }))
        setAvailableLicenses(formattedLicenses)
      } else {
        setAvailableLicenses([])
      }
      
      setStep('licenses')
      setSuccess('Login realizado com sucesso!')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Erro de conexão')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async () => {
    setLoading(true)
    setError('')

    if (registerForm.password !== registerForm.confirmPassword) {
      setError('As senhas não coincidem')
      setLoading(false)
      return
    }

    try {
      const response = await window.electronAPI.fetch(`${await window.electronAPI.license.getSaasApiUrl()}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: registerForm.name,
          email: registerForm.email,
          password: registerForm.password,
          source: 'desktop'
        })
      })

      if (!response.ok) {
        console.error('Registration failed:', response.status, response.statusText, response.data)
        
        let errorMessage = 'Erro ao criar conta'
        if (typeof response.data === 'object' && response.data?.message) {
          errorMessage = response.data.message
        } else if (typeof response.data === 'string' && response.data.includes('<!DOCTYPE')) {
          errorMessage = 'Serviço de registro indisponível. Verifique se o painel SaaS está rodando.'
        }
        
        throw new Error(errorMessage)
      }

      const data = response.data
      setUserSession(data.user)
      
      // Use licenses from registration response (if any)
      if (data.availableLicenses) {
        // Convert the license format from the API to our interface
        const formattedLicenses: License[] = data.availableLicenses.map((license: any) => ({
          id: license.id,
          key: `MM-${license.type}-${(license.id || '').slice(-8)}`, // Generate key format
          type: license.type,
          status: license.currentActivations < license.maxDevices ? 'active' : 'active', // Assume active if from login
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // Default 1 year from now
          maxDevices: license.maxDevices,
          activeDevices: license.currentActivations,
          features: license.features || [],
          planName: license.name,
          description: license.description
        }))
        setAvailableLicenses(formattedLicenses)
      } else {
        setAvailableLicenses([])
      }
      
      setStep('licenses')
      setSuccess('Conta criada com sucesso!')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Erro de conexão')
    } finally {
      setLoading(false)
    }
  }

  const handleLicenseActivation = async (license: License) => {
    setSelectedLicense(license)
    setStep('activating')
    setLoading(true)
    setError('')

    try {
      // Activate the selected license on this device
      const deviceId = await window.electronAPI.license.getDeviceId()
      const activationResponse = await window.electronAPI.license.activateLicenseWithCredentials({
        email: loginForm.email || registerForm.email,
        password: loginForm.password || registerForm.password,
        licenseKey: license.key,
        deviceId
      })

      if (!activationResponse.success) {
        throw new Error(activationResponse.error || 'Erro na ativação')
      }

      setSuccess('Licença ativada com sucesso!')
      onLicenseActivated(activationResponse)
      
      // Close dialog after a short delay
      setTimeout(() => {
        onClose()
      }, 2000)

    } catch (error) {
      setError(error instanceof Error ? error.message : 'Erro de conexão')
      setStep('licenses')
    } finally {
      setLoading(false)
    }
  }

  const getLicenseIcon = (type: string) => {
    switch (type) {
      case 'BASIC': return Shield
      case 'PREMIUM': return Zap
      case 'PRO': return Crown
      default: return Shield
    }
  }

  const getLicenseColor = (status: string) => {
    switch (status) {
      case 'active': return 'border-green-200 bg-green-50'
      case 'expired': return 'border-red-200 bg-red-50'
      case 'suspended': return 'border-orange-200 bg-orange-50'
      default: return 'border-gray-200 bg-gray-50'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800 border-green-200'
      case 'expired': return 'bg-red-100 text-red-800 border-red-200'
      case 'suspended': return 'bg-orange-100 text-orange-800 border-orange-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR')
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            {step === 'login' && 'Acesso à Conta'}
            {step === 'register' && 'Criar Conta'}
            {step === 'licenses' && 'Suas Licenças'}
            {step === 'activating' && 'Ativando Licença'}
          </DialogTitle>
        </DialogHeader>

        {/* Error/Success Messages */}
        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800">
            <AlertTriangle className="h-4 w-4" />
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-green-800">
            <CheckCircle className="h-4 w-4" />
            {success}
          </div>
        )}

        {/* Login Step */}
        {step === 'login' && (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <h3 className="text-lg font-medium">Entre na sua conta</h3>
              <p className="text-sm text-muted-foreground">
                Faça login para ativar sua licença diretamente no aplicativo
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="seu@email.com"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm(prev => ({ ...prev, password: e.target.value }))}
                    placeholder="••••••••"
                    className="pl-10"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <Button onClick={handleLogin} disabled={loading} className="w-full">
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Entrando...
                  </>
                ) : (
                  'Entrar'
                )}
              </Button>

              <div className="text-center">
                <span className="text-sm text-muted-foreground">Não tem conta? </span>
                <Button variant="link" onClick={() => setStep('register')} className="p-0">
                  Criar conta
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Register Step */}
        {step === 'register' && (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <h3 className="text-lg font-medium">Criar nova conta</h3>
              <p className="text-sm text-muted-foreground">
                Crie sua conta e ative sua licença em segundos
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="name"
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Seu nome"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reg-email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="reg-email"
                    type="email"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="seu@email.com"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reg-password">Senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="reg-password"
                    type="password"
                    value={registerForm.password}
                    onChange={(e) => setRegisterForm(prev => ({ ...prev, password: e.target.value }))}
                    placeholder="••••••••"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirmar Senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="confirm-password"
                    type="password"
                    value={registerForm.confirmPassword}
                    onChange={(e) => setRegisterForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    placeholder="••••••••"
                    className="pl-10"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <Button onClick={handleRegister} disabled={loading} className="w-full">
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Criando conta...
                  </>
                ) : (
                  'Criar conta'
                )}
              </Button>

              <div className="text-center">
                <span className="text-sm text-muted-foreground">Já tem conta? </span>
                <Button variant="link" onClick={() => setStep('login')} className="p-0">
                  Fazer login
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Licenses Selection Step */}
        {step === 'licenses' && (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <h3 className="text-lg font-medium">Bem-vindo, {userSession?.name}!</h3>
              <p className="text-sm text-muted-foreground">
                {availableLicenses.length > 0 
                  ? 'Escolha uma licença para ativar neste dispositivo'
                  : 'Você não possui licenças disponíveis'
                }
              </p>
            </div>

            {availableLicenses.length === 0 ? (
              <div className="text-center py-8">
                <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">
                  Nenhuma licença encontrada na sua conta
                </p>
                <p className="text-sm text-muted-foreground mb-4">
                  Para adquirir uma licença, acesse o painel SaaS
                </p>
                <Button 
                  variant="outline" 
                  onClick={() => window.electronAPI.license.openSaaSDashboard()}
                >
                  Ir para o Painel SaaS
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {availableLicenses.map((license) => {
                  const IconComponent = getLicenseIcon(license.type)
                  const canActivate = license.status === 'active' && license.activeDevices < license.maxDevices
                  
                  return (
                    <Card 
                      key={license.id} 
                      className={`transition-all ${canActivate ? 'cursor-pointer hover:shadow-lg' : 'opacity-60'} ${getLicenseColor(license.status)}`}
                      onClick={canActivate ? () => handleLicenseActivation(license) : undefined}
                    >
                      <CardHeader className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-white rounded-full shadow-sm">
                              <IconComponent className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <CardTitle className="text-lg">{license.planName}</CardTitle>
                              <p className="text-sm text-muted-foreground">{license.description}</p>
                            </div>
                          </div>
                          <Badge className={getStatusColor(license.status)}>
                            {license.status === 'active' ? 'Ativa' : 
                             license.status === 'expired' ? 'Expirada' : 'Suspensa'}
                          </Badge>
                        </div>
                        
                        <div className="text-sm space-y-1">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Expira em:</span>
                            <span>{formatDate(license.expiresAt)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Dispositivos:</span>
                            <span>{license.activeDevices}/{license.maxDevices === 999 ? '∞' : license.maxDevices}</span>
                          </div>
                        </div>
                      </CardHeader>
                      
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          {license.features.slice(0, 3).map((feature, index) => (
                            <div key={index} className="flex items-center gap-2 text-sm">
                              <CheckCircle className="h-3 w-3 text-green-500 flex-shrink-0" />
                              <span>{feature}</span>
                            </div>
                          ))}
                          {license.features.length > 3 && (
                            <div className="text-xs text-muted-foreground">
                              +{license.features.length - 3} funcionalidades
                            </div>
                          )}
                        </div>
                        
                        {!canActivate && (
                          <div className="text-xs text-muted-foreground bg-yellow-50 p-2 rounded">
                            {license.status !== 'active' 
                              ? 'Licença não ativa' 
                              : 'Limite de dispositivos atingido'
                            }
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}

            <div className="text-center">
              <Button variant="outline" onClick={() => setStep('login')}>
                Voltar
              </Button>
            </div>
          </div>
        )}

        {/* Activating Step */}
        {step === 'activating' && (
          <div className="space-y-6 text-center py-8">
            <div className="flex justify-center">
              <div className="p-4 bg-primary/10 rounded-full">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-medium">Ativando licença...</h3>
              <p className="text-sm text-muted-foreground">
                Configurando a licença {selectedLicense?.planName} para este dispositivo
              </p>
            </div>
            {loading && (
              <div className="text-sm text-muted-foreground">
                Aguarde enquanto processamos sua licença
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}