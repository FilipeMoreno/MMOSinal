import React, { useState } from 'react'
import { Shield, AlertTriangle, CheckCircle, Clock, Monitor, Smartphone, RefreshCw, UserPlus } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { LicenseStatus } from '../../shared/types'
import { LoginLicenseDialog } from './LoginLicenseDialog'

interface LicenseSettingsCardProps {
  licenseStatus: LicenseStatus | null
  deviceId: string
  onOpenActivation: () => void
  onDeactivateLicense: () => void
  onSyncWithRemote: () => void
  onLicenseUpdated: () => void
}

export function LicenseSettingsCard({ 
  licenseStatus, 
  deviceId, 
  onOpenActivation, 
  onDeactivateLicense,
  onSyncWithRemote,
  onLicenseUpdated 
}: LicenseSettingsCardProps) {
  const [syncing, setSyncing] = useState(false)
  const [showLoginDialog, setShowLoginDialog] = useState(false)
  const getStatusIcon = () => {
    if (!licenseStatus) return <AlertTriangle className="h-5 w-5 text-gray-500" />
    
    switch (licenseStatus.status) {
      case 'active':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'trial':
        return <Clock className="h-5 w-5 text-blue-500" />
      case 'expired':
        return <AlertTriangle className="h-5 w-5 text-red-500" />
      default:
        return <AlertTriangle className="h-5 w-5 text-gray-500" />
    }
  }

  const getStatusBadge = () => {
    if (!licenseStatus) {
      return <Badge variant="outline">Não Configurado</Badge>
    }

    switch (licenseStatus.status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800 border-green-200">Ativo</Badge>
      case 'trial':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200">
          Trial ({licenseStatus.trialDaysLeft} dias restantes)
        </Badge>
      case 'expired':
        return <Badge className="bg-red-100 text-red-800 border-red-200">Expirado</Badge>
      default:
        return <Badge variant="outline">Inativo</Badge>
    }
  }

  const getStatusDescription = () => {
    if (!licenseStatus) {
      return "Nenhuma licença ativa. Inicie um período de avaliação ou ative uma licença."
    }

    switch (licenseStatus.status) {
      case 'active':
        return `Licença válida até ${new Date(licenseStatus.expiresAt!).toLocaleDateString('pt-BR')}`
      case 'trial':
        return `Período de avaliação: ${licenseStatus.trialDaysLeft} dias restantes`
      case 'expired':
        return "Licença expirada. Renove sua licença para continuar usando."
      default:
        return "Licença inativa. Entre em contato com o suporte."
    }
  }

  const formatDeviceId = (id: string) => {
    return id.match(/.{1,4}/g)?.join('-') || id
  }

  return (
    <>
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
              <div className="font-medium">Status da Licença</div>
              <div className="text-sm text-muted-foreground">
                {getStatusDescription()}
              </div>
            </div>
          </div>
          {getStatusBadge()}
        </div>

        {/* Device Information */}
        <div className="space-y-3">
          <h4 className="font-medium flex items-center gap-2">
            <Monitor className="h-4 w-4" />
            Informações do Dispositivo
          </h4>
          <div className="p-3 bg-muted rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">ID do Dispositivo:</span>
              <code className="text-xs font-mono bg-background px-2 py-1 rounded">
                {formatDeviceId(deviceId)}
              </code>
            </div>
          </div>
        </div>

        {/* License Features */}
        {licenseStatus && licenseStatus.features.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium">Funcionalidades Incluídas</h4>
            <div className="flex flex-wrap gap-2">
              {licenseStatus.features.map((feature, index) => (
                <Badge key={index} variant="outline">
                  {feature === 'basic' ? 'Funcionalidades Básicas' : 
                   feature === 'cloud' ? 'Backup na Nuvem' :
                   feature === 'premium' ? 'Funcionalidades Premium' : feature}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3">
          <h4 className="font-medium">Ações</h4>
          <div className="flex flex-col gap-2">
            {/* Sync button - always available (for both licensed users and to verify status) */}
            <Button 
              variant="outline" 
              onClick={async () => {
                setSyncing(true)
                try {
                  await onSyncWithRemote()
                } finally {
                  setSyncing(false)
                }
              }}
              disabled={syncing}
              className="w-full"
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Sincronizando...' : licenseStatus ? 'Sincronizar com SaaS' : 'Verificar Status da Licença'}
            </Button>
            
            {!licenseStatus || licenseStatus.needsActivation ? (
              <>
                <Button onClick={() => setShowLoginDialog(true)} className="w-full">
                  <UserPlus className="mr-2 h-4 w-4" />
                  Login e Ativar Licença
                </Button>
                <Button variant="outline" onClick={onOpenActivation} className="w-full">
                  <Smartphone className="mr-2 h-4 w-4" />
                  Ativação Tradicional
                </Button>
              </>
            ) : (
              <>
                {licenseStatus.status === 'trial' && (
                  <Button onClick={onOpenActivation} className="w-full">
                    <Smartphone className="mr-2 h-4 w-4" />
                    Converter Trial em Licença
                  </Button>
                )}
                {licenseStatus.status === 'expired' && (
                  <Button onClick={onOpenActivation} className="w-full">
                    <Smartphone className="mr-2 h-4 w-4" />
                    Renovar Licença
                  </Button>
                )}
                {licenseStatus.status === 'active' && (
                  <Button 
                    variant="outline" 
                    onClick={onDeactivateLicense} 
                    className="w-full"
                  >
                    Desativar Licença
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Security Notice */}
        <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-orange-600 mt-0.5" />
            <div className="text-sm">
              <div className="font-medium text-orange-800">Segurança da Licença</div>
              <div className="text-orange-700 mt-1">
                Este sistema monitora ativamente a integridade da licença. 
                Qualquer tentativa de modificação será detectada e registada.
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    <LoginLicenseDialog
      isOpen={showLoginDialog}
      onClose={() => setShowLoginDialog(false)}
      onLicenseActivated={(licenseData) => {
        setShowLoginDialog(false)
        onLicenseUpdated()
      }}
    />
  </>
)