// src/renderer/components/LicenseTestComponent.tsx
// Componente de teste para validar a integração do sistema de licença

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { LicenseFeatureGuard, FeatureBadge, LimitIndicator, useLicenseGuard } from './LicenseFeatureGuard'
import { useLicenseFeatures } from '../hooks/useLicenseFeatures'
import { Shield, Crown, Lock, Check, X, AlertTriangle } from 'lucide-react'

export function LicenseTestComponent() {
  const { 
    loading, 
    isLicensed, 
    restrictions, 
    hasFeature, 
    getFeatureRestrictionMessage,
    canCreateFolder,
    canCreateSchedule,
    canCreateBackup
  } = useLicenseFeatures()

  const [testResults, setTestResults] = React.useState<any>({})

  const testFeatures = async () => {
    const features = [
      'basic_audio',
      'advanced_scheduling', 
      'unlimited_folders',
      'backup_restore',
      'auto_updates',
      'system_tray',
      'shortcuts',
      'priority_support',
      'network_sync',
      'advanced_logging',
      'time_sync',
      'multi_campus',
      'api_access',
      'white_label',
      'custom_branding'
    ]

    const results: any = {}
    
    for (const feature of features) {
      try {
        results[feature] = await hasFeature(feature)
      } catch (error) {
        results[feature] = false
      }
    }

    // Test limits
    results.canCreateFolder = await canCreateFolder(3)
    results.canCreateSchedule = await canCreateSchedule(7)
    results.canCreateBackup = await canCreateBackup(2)

    setTestResults(results)
  }

  React.useEffect(() => {
    if (!loading) {
      testFeatures()
    }
  }, [loading])

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center">Carregando testes de licença...</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Status Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Status da Licença - Teste de Integração
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span>Status geral:</span>
            <Badge variant={isLicensed ? 'default' : 'secondary'}>
              {isLicensed ? 'LICENCIADO' : 'TRIAL/EXPIRADO'}
            </Badge>
          </div>
          
          {restrictions && (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>Max Pastas: {restrictions.maxFolders === -1 ? 'Ilimitado' : restrictions.maxFolders}</div>
              <div>Max Agendamentos: {restrictions.maxSchedules === -1 ? 'Ilimitado' : restrictions.maxSchedules}</div>
              <div>Max Backups: {restrictions.maxBackups === -1 ? 'Ilimitado' : restrictions.maxBackups}</div>
              <div>Funcionalidades Avançadas: {restrictions.advancedFeatures ? 'Sim' : 'Não'}</div>
            </div>
          )}
          
          <Button onClick={testFeatures} size="sm">
            🔄 Recarregar Testes
          </Button>
        </CardContent>
      </Card>

      {/* Feature Tests */}
      <Card>
        <CardHeader>
          <CardTitle>Teste de Funcionalidades</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
            {Object.entries(testResults).map(([feature, hasAccess]) => {
              if (typeof hasAccess !== 'boolean') return null
              
              return (
                <div key={feature} className="flex items-center justify-between p-2 border rounded">
                  <span className="font-mono text-xs">{feature}</span>
                  {hasAccess ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <X className="h-4 w-4 text-red-600" />
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* License Guards Test */}
      <Card>
        <CardHeader>
          <CardTitle>Teste de License Guards</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Basic Feature - Should be available */}
          <div>
            <h4 className="font-medium mb-2">Funcionalidade Básica (basic_audio)</h4>
            <LicenseFeatureGuard feature="basic_audio">
              <div className="p-3 bg-green-50 border border-green-200 rounded">
                ✅ Áudio básico disponível! Esta funcionalidade está liberada.
              </div>
            </LicenseFeatureGuard>
          </div>

          {/* Advanced Feature - May be restricted */}
          <div>
            <h4 className="font-medium mb-2">Funcionalidade Avançada (network_sync)</h4>
            <LicenseFeatureGuard feature="network_sync">
              <div className="p-3 bg-blue-50 border border-blue-200 rounded">
                🌐 Sincronização de rede ativa! Funcionalidade premium disponível.
              </div>
            </LicenseFeatureGuard>
          </div>

          {/* Enterprise Feature - Likely restricted */}
          <div>
            <h4 className="font-medium mb-2">Funcionalidade Enterprise (white_label)</h4>
            <LicenseFeatureGuard feature="white_label">
              <div className="p-3 bg-purple-50 border border-purple-200 rounded">
                🏷️ White Label ativo! Funcionalidade exclusiva Enterprise disponível.
              </div>
            </LicenseFeatureGuard>
          </div>
        </CardContent>
      </Card>

      {/* Feature Badges Test */}
      <Card>
        <CardHeader>
          <CardTitle>Teste de Feature Badges</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <FeatureBadge feature="basic_audio">
              <Button variant="outline">Funcionalidade Básica</Button>
            </FeatureBadge>
            
            <FeatureBadge feature="network_sync">
              <Button variant="outline">Sync de Rede</Button>
            </FeatureBadge>
            
            <FeatureBadge feature="white_label">
              <Button variant="outline">White Label</Button>
            </FeatureBadge>
          </div>
        </CardContent>
      </Card>

      {/* Limits Test */}
      {restrictions && (
        <Card>
          <CardHeader>
            <CardTitle>Teste de Limites</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {restrictions.maxFolders !== -1 && (
              <div>
                <h4 className="font-medium mb-2">Limite de Pastas</h4>
                <LimitIndicator 
                  current={3} 
                  max={restrictions.maxFolders} 
                  feature="folders" 
                />
              </div>
            )}
            
            {restrictions.maxSchedules !== -1 && (
              <div>
                <h4 className="font-medium mb-2">Limite de Agendamentos</h4>
                <LimitIndicator 
                  current={7} 
                  max={restrictions.maxSchedules} 
                  feature="schedules" 
                />
              </div>
            )}
            
            {restrictions.maxBackups !== -1 && (
              <div>
                <h4 className="font-medium mb-2">Limite de Backups</h4>
                <LimitIndicator 
                  current={2} 
                  max={restrictions.maxBackups} 
                  feature="backups" 
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Hook Test */}
      <TestHookComponent />
    </div>
  )
}

// Componente para testar o useLicenseGuard hook
function TestHookComponent() {
  const { hasAccess, featureInfo, loading } = useLicenseGuard('priority_support')

  return (
    <Card>
      <CardHeader>
        <CardTitle>Teste do Hook useLicenseGuard</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div>Verificando acesso...</div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span>Suporte Prioritário:</span>
              <Badge variant={hasAccess ? 'default' : 'destructive'}>
                {hasAccess ? 'DISPONÍVEL' : 'RESTRITO'}
              </Badge>
            </div>
            
            {featureInfo && (
              <div className="text-sm text-muted-foreground">
                <p>Motivo: {featureInfo.reason}</p>
                <p>Tipo de licença: {featureInfo.licenseType || 'N/A'}</p>
                <p>Upgrade necessário: {featureInfo.upgradeRequired ? 'Sim' : 'Não'}</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}