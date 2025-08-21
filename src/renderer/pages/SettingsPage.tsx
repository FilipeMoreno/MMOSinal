import React, { useState, useEffect } from 'react'
import { ArrowLeft, Download, RefreshCw } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { SettingsManager } from '../components/SettingsManager'
import { Label } from '../components/ui/label'
import LogViewer from '../components/LogViewer'
import R2BackupSettings from '../components/R2BackupSettings'

interface SettingsPageProps {
  onThemeChange: () => void
  currentTheme: 'light' | 'dark'
  onNavigateBack: () => void
  onShortcutsChanged?: () => void
}

function SettingsPage({ onThemeChange, currentTheme, onNavigateBack, onShortcutsChanged }: SettingsPageProps) {
  const [licenseStatus, setLicenseStatus] = useState<any>(null)
  const [licenseInfo, setLicenseInfo] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showLogs, setShowLogs] = useState(false)

  const loadLicenseInfo = async () => {
    if (!window.electronAPI?.license) return
    
    try {
      setLoading(true)
      const [status, info] = await Promise.all([
        window.electronAPI.license.getStatus(),
        window.electronAPI.license.getInfo()
      ])
      
      setLicenseStatus(status)
      setLicenseInfo(info)
    } catch (error) {
      console.error('Error loading license info:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLicenseInfo()
  }, [])

  const handleDeactivateLicense = async () => {
    if (!window.electronAPI?.license) return
    
    try {
      const result = await window.electronAPI.license.deactivate()
      if (result.success) {
        await loadLicenseInfo() // Recarrega as informações
      }
    } catch (error) {
      console.error('Error deactivating license:', error)
    }
  }

  const handleShowLicenseManager = () => {
    // Navegará para uma página de gerenciamento de licença
    if (window.electronAPI?.navigation) {
      window.electronAPI.navigation.showLicenseManager?.()
    } else {
      // Fallback: reload para forçar aparição da tela de licença
      window.location.reload()
    }
  }

  const handleViewLicenseDetails = () => {
    // Navigate to license details page
    if (window.electronAPI?.navigation) {
      window.electronAPI.navigation.navigate?.('license-details')
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6">
        <header className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={onNavigateBack}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Button>
          </div>
          <h1 className="text-3xl font-bold text-primary">Configurações</h1>
          <p className="text-muted-foreground mt-2">Gerencie as configurações do sistema</p>
        </header>
        
        <main>
          <SettingsManager onThemeChange={onThemeChange} currentTheme={currentTheme} onShortcutsChanged={onShortcutsChanged} />

          {/* Seção de Logs */}
          <Card className="mt-8">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Logs do Sistema</CardTitle>
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => setShowLogs(!showLogs)}
                >
                  {showLogs ? 'Ocultar' : 'Mostrar'} Logs
                </Button>
              </div>
            </CardHeader>
            {showLogs && (
              <CardContent>
                <LogViewer />
              </CardContent>
            )}
          </Card>

          {/* Seção R2 Backup */}
          <div className="mt-8">
            <R2BackupSettings />
          </div>

          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Licença</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-4">
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  <span className="text-sm text-muted-foreground">Carregando informações da licença...</span>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Status da Licença */}
                  <div className="flex items-center gap-2">
                    <Label>Status:</Label>
                    <span className={`font-medium ${
                      licenseStatus?.licensed && licenseStatus?.hasActiveLicense ? 'text-green-600' : 
                      licenseStatus?.licensed && !licenseStatus?.hasActiveLicense ? 'text-orange-600' : 'text-red-600'
                    }`}>
                      {licenseStatus?.licensed && licenseStatus?.hasActiveLicense ? 'Ativa' : 
                       licenseStatus?.licensed && !licenseStatus?.hasActiveLicense ? 'Trial Ativo' : 'Inativa'}
                    </span>
                  </div>
                  
                  {/* Informações da Licença Ativa */}
                  {licenseInfo?.licenseInfo && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Label>Chave:</Label>
                        <span className="font-mono text-sm bg-muted px-2 py-1 rounded">
                          {licenseInfo.licenseInfo.key}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Label>Tipo:</Label>
                        <span className="font-medium capitalize">
                          {licenseInfo.licenseInfo.type}
                        </span>
                      </div>
                      
                      {licenseInfo.licenseInfo.expiryDate && (
                        <div className="flex items-center gap-2">
                          <Label>Expira em:</Label>
                          <span className="text-sm">
                            {new Date(licenseInfo.licenseInfo.expiryDate).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                      )}
                      
                      {licenseStatus?.daysRemaining && (
                        <div className="flex items-center gap-2">
                          <Label>Dias restantes:</Label>
                          <span className="text-sm font-medium">
                            {licenseStatus.daysRemaining} dias
                          </span>
                        </div>
                      )}
                      
                      {licenseInfo.licenseInfo.customerInfo && (
                        <div className="border-t pt-3 mt-3">
                          <h4 className="text-sm font-medium mb-2">Informações do Cliente:</h4>
                          <div className="space-y-1 text-sm">
                            <div className="flex items-center gap-2">
                              <Label className="text-xs">Nome:</Label>
                              <span>{licenseInfo.licenseInfo.customerInfo.name}</span>
                            </div>
                            {licenseInfo.licenseInfo.customerInfo.email && (
                              <div className="flex items-center gap-2">
                                <Label className="text-xs">Email:</Label>
                                <span>{licenseInfo.licenseInfo.customerInfo.email}</span>
                              </div>
                            )}
                            {licenseInfo.licenseInfo.customerInfo.company && (
                              <div className="flex items-center gap-2">
                                <Label className="text-xs">Empresa:</Label>
                                <span>{licenseInfo.licenseInfo.customerInfo.company}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Trial Info */}
                  {licenseStatus?.licensed && !licenseStatus?.hasActiveLicense && (
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-medium text-orange-800 mb-1">Período Trial</h4>
                          <p className="text-xs text-orange-700">
                            Você está no período de demonstração.
                            {licenseStatus?.daysRemaining && ` ${licenseStatus.daysRemaining} dias restantes.`}
                          </p>
                        </div>
                        <Button 
                          size="sm" 
                          className="bg-orange-600 hover:bg-orange-700 text-white"
                          onClick={handleShowLicenseManager}
                        >
                          🔑 Ativar Licença
                        </Button>
                      </div>
                    </div>
                  )}
                  
                  {/* Sem Licença */}
                  {!licenseStatus?.licensed && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                      <h4 className="text-sm font-medium text-red-800 mb-1">Sem Licença Ativa</h4>
                      <p className="text-xs text-red-700">
                        O aplicativo não está licenciado. Por favor, ative sua licença.
                        {licenseStatus?.error && ` (${licenseStatus.error})`}
                      </p>
                    </div>
                  )}
                  
                  {/* Botões de Ação */}
                  <div className="flex gap-2 pt-2">
                    <Button onClick={loadLicenseInfo} variant="outline" size="sm">
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Atualizar
                    </Button>
                    
                    {licenseInfo?.licenseInfo && (
                      <>
                        <Button onClick={handleViewLicenseDetails} variant="outline" size="sm">
                          Ver Detalhes
                        </Button>
                        <Button onClick={handleDeactivateLicense} variant="outline" size="sm">
                          Desativar Licença
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  )
}

export default SettingsPage