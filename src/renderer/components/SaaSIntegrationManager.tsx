import React, { useState, useEffect } from 'react'
import { 
  Shield, 
  Cloud, 
  MessageSquare, 
  ExternalLink,
  Key,
  Settings,
  AlertTriangle,
  CheckCircle,
  Clock,
  RefreshCw
} from 'lucide-react'

interface LicenseStatus {
  licensed: boolean
  isTrialActive: boolean
  trialDaysLeft: number
  features: string[]
  status: 'active' | 'expired' | 'trial' | 'inactive'
  needsActivation: boolean
  expiresAt?: string
}

interface LicenseInfo {
  id: string
  userId: string
  deviceId: string
  licenseKey: string
  status: string
  expiresAt: string
  activatedAt: string
  features: string[]
}

export const SaaSIntegrationManager: React.FC = () => {
  const [licenseStatus, setLicenseStatus] = useState<LicenseStatus | null>(null)
  const [licenseInfo, setLicenseInfo] = useState<LicenseInfo | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [activationToken, setActivationToken] = useState('')
  const [isActivating, setIsActivating] = useState(false)

  useEffect(() => {
    loadLicenseData()
  }, [])

  const loadLicenseData = async () => {
    try {
      setIsLoading(true)
      const [status, info] = await Promise.all([
        window.electronAPI.license.getStatus(),
        window.electronAPI.license.getInfo()
      ])
      setLicenseStatus(status)
      setLicenseInfo(info)
    } catch (error) {
      console.error('Error loading license data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleStartTrial = async () => {
    try {
      setIsLoading(true)
      const result = await window.electronAPI.license.startTrial()
      if (result.success) {
        await loadLicenseData()
      } else {
        alert(`Erro ao iniciar trial: ${result.error}`)
      }
    } catch (error) {
      console.error('Error starting trial:', error)
      alert('Erro ao iniciar trial')
    } finally {
      setIsLoading(false)
    }
  }

  const handleActivateLicense = async () => {
    if (!activationToken.trim()) {
      alert('Por favor, insira o token de ativação')
      return
    }

    try {
      setIsActivating(true)
      const result = await window.electronAPI.license.activate(activationToken)
      if (result.success) {
        setActivationToken('')
        await loadLicenseData()
        alert('Licença ativada com sucesso!')
      } else {
        alert(`Erro na ativação: ${result.error}`)
      }
    } catch (error) {
      console.error('Error activating license:', error)
      alert('Erro na ativação da licença')
    } finally {
      setIsActivating(false)
    }
  }

  const handleOpenActivationFlow = async () => {
    try {
      // Open SaaS dashboard for license management
      await window.electronAPI.license.openSaaSDashboard()
    } catch (error) {
      console.error('Error opening SaaS dashboard:', error)
    }
  }

  const handleOpenSaaSDashboard = async () => {
    try {
      await window.electronAPI.license.openSaaSDashboard()
    } catch (error) {
      console.error('Error opening SaaS dashboard:', error)
    }
  }

  const handleOpenSupportTicket = async (subject?: string, category?: string) => {
    try {
      await window.electronAPI.license.openSupportTicket(subject, category)
    } catch (error) {
      console.error('Error opening support ticket:', error)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-600 bg-green-100'
      case 'trial':
        return 'text-blue-600 bg-blue-100'
      case 'expired':
        return 'text-red-600 bg-red-100'
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return 'Ativa'
      case 'trial':
        return 'Trial'
      case 'expired':
        return 'Expirada'
      case 'inactive':
        return 'Inativa'
      default:
        return 'Desconhecida'
    }
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-center py-8">
          <RefreshCw className="w-6 h-6 animate-spin text-gray-400 mr-2" />
          <span className="text-gray-500">Carregando informações da licença...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* License Status Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900 flex items-center">
            <Shield className="w-5 h-5 mr-2 text-primary-600" />
            Status da Licença
          </h3>
          <button
            onClick={loadLicenseData}
            className="text-gray-400 hover:text-gray-600"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
        
        {licenseStatus ? (
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(licenseStatus.status)}`}>
                {getStatusText(licenseStatus.status)}
              </span>
              {licenseStatus.isTrialActive && (
                <span className="text-sm text-orange-600">
                  {licenseStatus.trialDaysLeft} dias restantes
                </span>
              )}
            </div>
            
            {licenseInfo && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Chave:</span>
                  <p className="text-gray-900 font-mono">{licenseInfo.licenseKey}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Expira em:</span>
                  <p className="text-gray-900">
                    {new Date(licenseInfo.expiresAt).toLocaleDateString('pt-PT')}
                  </p>
                </div>
                <div className="md:col-span-2">
                  <span className="font-medium text-gray-700">Funcionalidades:</span>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {licenseInfo.features.map((feature, index) => (
                      <span 
                        key={index}
                        className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
                      >
                        {feature}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-4">
            <AlertTriangle className="w-8 h-8 text-orange-500 mx-auto mb-2" />
            <p className="text-gray-600 mb-4">Nenhuma licença encontrada</p>
            <button
              onClick={handleStartTrial}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
            >
              Iniciar Trial Gratuito
            </button>
          </div>
        )}
      </div>

      {/* Activation Section */}
      {licenseStatus?.needsActivation && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <Key className="w-5 h-5 mr-2 text-primary-600" />
            Ativar Licença
          </h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Token de Ativação
              </label>
              <input
                type="text"
                value={activationToken}
                onChange={(e) => setActivationToken(e.target.value)}
                placeholder="Cole aqui o token de ativação"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={handleActivateLicense}
                disabled={isActivating || !activationToken.trim()}
                className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isActivating ? 'Ativando...' : 'Ativar Licença'}
              </button>
              
              <button
                onClick={handleOpenActivationFlow}
                className="border border-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-50 transition-colors flex items-center"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Gerenciar Licenças
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SaaS Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
          <Cloud className="w-5 h-5 mr-2 text-primary-600" />
          Painel SaaS
        </h3>
        
        <p className="text-gray-600 mb-4">
          Acesse o painel SaaS para gerir licenças, ver backups na nuvem e abrir chamados.
        </p>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <button
            onClick={handleOpenSaaSDashboard}
            className="flex items-center justify-center px-4 py-3 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            <Settings className="w-4 h-4 mr-2" />
            Dashboard
          </button>
          
          <button
            onClick={() => handleOpenSupportTicket('Problema técnico', 'technical')}
            className="flex items-center justify-center px-4 py-3 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            <MessageSquare className="w-4 h-4 mr-2" />
            Suporte Técnico
          </button>
          
          <button
            onClick={() => handleOpenSupportTicket('Problema com licença', 'license')}
            className="flex items-center justify-center px-4 py-3 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            <Key className="w-4 h-4 mr-2" />
            Suporte Licenças
          </button>
        </div>
      </div>

      {/* Feature Status */}
      {licenseStatus?.licensed && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Funcionalidades Disponíveis
          </h3>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-gray-700">Backup na Nuvem</span>
              {licenseStatus.features.includes('cloud_backup') ? (
                <CheckCircle className="w-5 h-5 text-green-500" />
              ) : (
                <Clock className="w-5 h-5 text-gray-400" />
              )}
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-gray-700">Suporte Prioritário</span>
              {licenseStatus.features.includes('priority_support') ? (
                <CheckCircle className="w-5 h-5 text-green-500" />
              ) : (
                <Clock className="w-5 h-5 text-gray-400" />
              )}
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-gray-700">Funcionalidades Premium</span>
              {licenseStatus.features.includes('premium') ? (
                <CheckCircle className="w-5 h-5 text-green-500" />
              ) : (
                <Clock className="w-5 h-5 text-gray-400" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SaaSIntegrationManager