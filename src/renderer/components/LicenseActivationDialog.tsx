import React from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { Progress } from './ui/progress'
import { AlertCircle, CheckCircle, Clock, Key, Globe, Shield } from 'lucide-react'
import { LicenseStatus } from '../../shared/types'

interface LicenseActivationDialogProps {
  open: boolean
  onClose: () => void
  licenseStatus: LicenseStatus | null
  onStartTrial: () => Promise<void>
  onActivateLicense: () => Promise<void>
  isLoading?: boolean
  error?: string
}

export function LicenseActivationDialog({
  open,
  onClose,
  licenseStatus,
  onStartTrial,
  onActivateLicense,
  isLoading = false,
  error
}: LicenseActivationDialogProps) {
  const [activationStep, setActivationStep] = React.useState<'choose' | 'trial' | 'activating'>('choose')

  const handleStartTrial = async () => {
    setActivationStep('trial')
    try {
      await onStartTrial()
      onClose()
    } catch (error) {
      setActivationStep('choose')
    }
  }

  const handleActivateLicense = async () => {
    setActivationStep('activating')
    try {
      await onActivateLicense()
      onClose()
    } catch (error) {
      setActivationStep('choose')
    }
  }

  const formatTimeRemaining = (hours: number) => {
    const days = Math.floor(hours / 24)
    const remainingHours = hours % 24
    
    if (days > 0) {
      return `${days}d ${remainingHours}h`
    }
    return `${remainingHours}h`
  }

  // Se já tem licença válida, mostra status
  if (licenseStatus?.licensed) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              MMOSinal Ativado
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">
                    {licenseStatus.isTrialActive ? 'Versão Trial' : 'Licença Completa'}
                  </CardTitle>
                  <Badge variant={licenseStatus.isTrialActive ? 'secondary' : 'default'}>
                    {licenseStatus.status === 'active' ? 'Ativa' : 
                     licenseStatus.status === 'trial' ? 'Trial' : 'Inativa'}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent>
                {licenseStatus.isTrialActive && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Tempo restante:</span>
                      <span className="font-medium">
                        {licenseStatus.trialDaysLeft} dia{licenseStatus.trialDaysLeft !== 1 ? 's' : ''}
                      </span>
                    </div>
                    
                    <Progress 
                      value={(licenseStatus.trialDaysLeft / 3) * 100} 
                      className="h-2"
                    />
                    
                    {licenseStatus.trialDaysLeft <= 1 && (
                      <div className="flex items-center gap-2 p-3 bg-orange-50 rounded-lg">
                        <AlertCircle className="h-4 w-4 text-orange-600" />
                        <span className="text-sm text-orange-700">
                          Seu trial expira em breve. Ative uma licença para continuar usando.
                        </span>
                      </div>
                    )}
                  </div>
                )}
                
                {!licenseStatus.isTrialActive && licenseStatus.expiresAt && (
                  <div className="text-sm text-muted-foreground">
                    Expira em: {new Date(licenseStatus.expiresAt).toLocaleDateString('pt-BR')}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex gap-2">
              {licenseStatus.isTrialActive && (
                <Button onClick={handleActivateLicense} className="flex-1">
                  <Key className="mr-2 h-4 w-4" />
                  Ativar Licença
                </Button>
              )}
              <Button variant="outline" onClick={onClose} className="flex-1">
                Continuar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-2xl" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-blue-600" />
            Bem-vindo ao MMOSinal
          </DialogTitle>
        </DialogHeader>

        {activationStep === 'choose' && (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <h3 className="text-lg font-semibold">Ative sua licença ou inicie o período de avaliação</h3>
              <p className="text-muted-foreground">
                MMOSinal agora oferece recursos premium com backup automático na nuvem e suporte técnico.
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-4 bg-red-50 rounded-lg border border-red-200">
                <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
                <span className="text-sm text-red-700">{error}</span>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-4">
              {/* Trial Option */}
              <Card className="border-2 hover:border-blue-300 transition-colors cursor-pointer" onClick={handleStartTrial}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-blue-600">
                    <Clock className="h-5 w-5" />
                    Período de Avaliação
                  </CardTitle>
                  <CardDescription>3 dias grátis para testar</CardDescription>
                </CardHeader>
                
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      Todas as funcionalidades básicas
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      Backup automático na nuvem
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      Sistema de agendamentos
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      Válido por 3 dias
                    </div>
                  </div>
                  
                  <Button 
                    className="w-full" 
                    variant="outline"
                    disabled={isLoading}
                    onClick={(e) => {
                      e.stopPropagation()
                      handleStartTrial()
                    }}
                  >
                    {isLoading ? 'Iniciando...' : 'Iniciar Avaliação Gratuita'}
                  </Button>
                </CardContent>
              </Card>

              {/* License Activation Option */}
              <Card className="border-2 hover:border-green-300 transition-colors cursor-pointer" onClick={handleActivateLicense}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-green-600">
                    <Key className="h-5 w-5" />
                    Ativar Licença
                  </CardTitle>
                  <CardDescription>Já possui uma licença?</CardDescription>
                </CardHeader>
                
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      Acesso completo e ilimitado
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      Backup automático na nuvem
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      Suporte técnico prioritário
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Globe className="h-4 w-4 text-blue-600" />
                      Ativação online
                    </div>
                  </div>
                  
                  <Button 
                    className="w-full" 
                    disabled={isLoading}
                    onClick={(e) => {
                      e.stopPropagation()
                      handleActivateLicense()
                    }}
                  >
                    {isLoading ? 'Ativando...' : 'Ativar Licença'}
                  </Button>
                </CardContent>
              </Card>
            </div>

            <div className="text-center">
              <p className="text-sm text-muted-foreground">
                A ativação da licença abrirá seu navegador para fazer login e selecionar uma licença.
              </p>
            </div>
          </div>
        )}

        {activationStep === 'trial' && (
          <div className="text-center space-y-4">
            <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              <Clock className="h-8 w-8 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Iniciando Período de Avaliação</h3>
              <p className="text-muted-foreground mt-2">
                Configurando seu período de avaliação de 3 dias...
              </p>
            </div>
            <Progress value={66} className="w-full" />
          </div>
        )}

        {activationStep === 'activating' && (
          <div className="text-center space-y-4">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <Key className="h-8 w-8 text-green-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Abrindo Portal de Ativação</h3>
              <p className="text-muted-foreground mt-2">
                Seu navegador será aberto para fazer login e ativar sua licença.
                <br />Após a ativação, retorne a este aplicativo.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2">
              <Globe className="h-5 w-5 text-blue-600" />
              <span className="text-sm text-muted-foreground">Redirecionando para o portal...</span>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}