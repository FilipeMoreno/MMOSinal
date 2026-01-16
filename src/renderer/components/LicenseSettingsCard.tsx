import React from 'react'
import { CheckCircle, Monitor } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { LicenseStatus } from '../../shared/types'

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
  const formatDeviceId = (id: string) => {
    return id.match(/.{1,4}/g)?.join('-') || id
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CheckCircle className="h-5 w-5 text-green-500" />
          MMOSinal - Versão Livre
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Status Overview */}
        <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
          <div className="flex items-center gap-3">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <div>
              <div className="font-medium">Sistema Completo</div>
              <div className="text-sm text-muted-foreground">
                Todas as funcionalidades disponíveis sem limitações
              </div>
            </div>
          </div>
          <Badge className="bg-green-100 text-green-800 border-green-200">Ativo</Badge>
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
        <div className="space-y-3">
          <h4 className="font-medium">Funcionalidades Incluídas</h4>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">Funcionalidades Básicas</Badge>
            <Badge variant="outline">Sistema de Agendamentos</Badge>
            <Badge variant="outline">Controles Manuais</Badge>
            <Badge variant="outline">Sem Limitações</Badge>
          </div>
        </div>

        {/* Info Notice */}
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 text-blue-600 mt-0.5" />
            <div className="text-sm">
              <div className="font-medium text-blue-800">Versão Livre</div>
              <div className="text-blue-700 mt-1">
                Esta é uma versão completa sem limitações do MMOSinal. 
                Todas as funcionalidades estão disponíveis.
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}