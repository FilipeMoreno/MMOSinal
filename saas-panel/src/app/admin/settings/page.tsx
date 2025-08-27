'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { 
  Settings,
  Mail,
  Bell,
  Globe,
  Palette,
  Database,
  Shield,
  Key,
  Cloud,
  Code,
  Save,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Info,
  Upload,
  Download,
  Trash2,
  Eye,
  EyeOff
} from 'lucide-react'
import { useConfirmationDialog } from '@/components/ui/confirmation-dialog'

interface SystemSettings {
  general: {
    siteName: string
    siteDescription: string
    siteUrl: string
    adminEmail: string
    timezone: string
    language: string
    maintenanceMode: boolean
  }
  email: {
    provider: 'SMTP' | 'SENDGRID' | 'MAILGUN' | 'SES'
    smtpHost?: string
    smtpPort?: number
    smtpUser?: string
    smtpPassword?: string
    fromEmail: string
    fromName: string
    testMode: boolean
  }
  notifications: {
    enableEmailNotifications: boolean
    enableSmsNotifications: boolean
    enableWebhooks: boolean
    webhookUrl?: string
    notifyOnNewUser: boolean
    notifyOnPayment: boolean
    notifyOnError: boolean
  }
  appearance: {
    theme: 'light' | 'dark' | 'auto'
    primaryColor: string
    logoUrl?: string
    faviconUrl?: string
    customCss?: string
  }
  api: {
    enableApi: boolean
    rateLimitPerHour: number
    requireAuthentication: boolean
    allowedOrigins: string[]
    enableDocumentation: boolean
  }
  storage: {
    provider: 'LOCAL' | 'S3' | 'DO_SPACES' | 'GCS'
    maxFileSize: number
    allowedExtensions: string[]
    s3Config?: {
      bucket: string
      region: string
      accessKey: string
      secretKey: string
    }
  }
  backup: {
    enableAutoBackup: boolean
    backupInterval: 'daily' | 'weekly' | 'monthly'
    retentionDays: number
    cloudProvider?: 'S3' | 'GCS' | 'AZURE'
  }
}

const fetchSystemSettings = async (): Promise<SystemSettings> => {
  const response = await fetch('/api/admin/settings')
  if (!response.ok) {
    throw new Error('Failed to fetch system settings')
  }
  return response.json()
}

const updateSystemSettings = async (settings: Partial<SystemSettings>): Promise<void> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings)
  })
  
  if (!response.ok) {
    throw new Error('Failed to update system settings')
  }
}

const testEmailSettings = async (): Promise<void> => {
  const response = await fetch('/api/admin/settings/test-email', {
    method: 'POST'
  })
  
  if (!response.ok) {
    throw new Error('Failed to test email settings')
  }
}

const resetToDefaults = async (): Promise<void> => {
  const response = await fetch('/api/admin/settings/reset', {
    method: 'POST'
  })
  
  if (!response.ok) {
    throw new Error('Failed to reset settings')
  }
}

export default function AdminSettingsPage() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('general')
  const [settingsChanged, setSettingsChanged] = useState(false)
  const [localSettings, setLocalSettings] = useState<SystemSettings | null>(null)
  const [showPasswords, setShowPasswords] = useState(false)
  const { confirm, Dialog } = useConfirmationDialog()

  const { data: settings, isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: fetchSystemSettings,
    onSuccess: (data) => {
      setLocalSettings(data)
    }
  })

  const updateMutation = useMutation({
    mutationFn: updateSystemSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] })
      setSettingsChanged(false)
    }
  })

  const testEmailMutation = useMutation({
    mutationFn: testEmailSettings
  })

  const resetMutation = useMutation({
    mutationFn: resetToDefaults,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] })
      setSettingsChanged(false)
    }
  })

  const tabs = [
    { id: 'general', name: 'Geral', icon: Settings },
    { id: 'email', name: 'Email', icon: Mail },
    { id: 'notifications', name: 'Notificações', icon: Bell },
    { id: 'appearance', name: 'Aparência', icon: Palette },
    { id: 'api', name: 'API', icon: Code },
    { id: 'storage', name: 'Armazenamento', icon: Database },
    { id: 'backup', name: 'Backup', icon: Cloud }
  ]

  const handleSettingChange = (section: keyof SystemSettings, field: string, value: any) => {
    if (!localSettings) return
    
    setLocalSettings(prev => ({
      ...prev!,
      [section]: {
        ...prev![section],
        [field]: value
      }
    }))
    setSettingsChanged(true)
  }

  const handleSaveSettings = () => {
    if (!localSettings) return
    updateMutation.mutate(localSettings)
  }

  const handleResetSettings = () => {
    confirm({
      title: 'Redefinir Configurações',
      description: 'Tem certeza que deseja restaurar todas as configurações para os valores padrão? Esta ação não pode ser desfeita.',
      variant: 'destructive',
      onConfirm: () => resetMutation.mutate()
    })
  }

  if (isLoading || !localSettings) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Dialog />
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Settings className="h-8 w-8 mr-3 text-primary-600" />
            Configurações do Sistema
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Configure todos os aspectos da plataforma
          </p>
        </div>
        <div className="flex space-x-3">
          <button 
            onClick={handleResetSettings}
            disabled={resetMutation.isPending}
            className="btn-secondary btn-sm flex items-center"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Restaurar Padrões
          </button>
          {settingsChanged && (
            <button 
              onClick={handleSaveSettings}
              disabled={updateMutation.isPending}
              className="btn-primary btn-sm flex items-center"
            >
              <Save className="h-4 w-4 mr-2" />
              {updateMutation.isPending ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          )}
        </div>
      </div>

      {/* Status Messages */}
      {updateMutation.isSuccess && (
        <div className="bg-success-50 border-l-4 border-success-400 p-4">
          <div className="flex">
            <CheckCircle className="h-5 w-5 text-success-400 mr-3" />
            <p className="text-sm text-success-800">Configurações salvas com sucesso!</p>
          </div>
        </div>
      )}

      {updateMutation.isError && (
        <div className="bg-danger-50 border-l-4 border-danger-400 p-4">
          <div className="flex">
            <AlertTriangle className="h-5 w-5 text-danger-400 mr-3" />
            <p className="text-sm text-danger-800">Erro ao salvar configurações. Tente novamente.</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4 mr-2" />
                {tab.name}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {activeTab === 'general' && (
          <div className="space-y-6">
            <div className="card">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Informações Gerais</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="label">Nome do Site</label>
                  <input
                    type="text"
                    value={localSettings.general.siteName}
                    onChange={(e) => handleSettingChange('general', 'siteName', e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">URL do Site</label>
                  <input
                    type="url"
                    value={localSettings.general.siteUrl}
                    onChange={(e) => handleSettingChange('general', 'siteUrl', e.target.value)}
                    className="input"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Descrição do Site</label>
                  <textarea
                    value={localSettings.general.siteDescription}
                    onChange={(e) => handleSettingChange('general', 'siteDescription', e.target.value)}
                    rows={3}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Email do Administrador</label>
                  <input
                    type="email"
                    value={localSettings.general.adminEmail}
                    onChange={(e) => handleSettingChange('general', 'adminEmail', e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Fuso Horário</label>
                  <select
                    value={localSettings.general.timezone}
                    onChange={(e) => handleSettingChange('general', 'timezone', e.target.value)}
                    className="input"
                  >
                    <option value="America/Sao_Paulo">São Paulo (GMT-3)</option>
                    <option value="America/New_York">New York (GMT-5)</option>
                    <option value="Europe/London">London (GMT+0)</option>
                  </select>
                </div>
              </div>
              
              <div className="mt-6">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={localSettings.general.maintenanceMode}
                    onChange={(e) => handleSettingChange('general', 'maintenanceMode', e.target.checked)}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Modo de manutenção</span>
                </label>
                <p className="mt-1 text-sm text-gray-500">
                  Quando ativado, apenas administradores podem acessar o site
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'email' && (
          <div className="space-y-6">
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Configurações de Email</h3>
                <button
                  onClick={() => testEmailMutation.mutate()}
                  disabled={testEmailMutation.isPending}
                  className="btn-secondary btn-sm flex items-center"
                >
                  <Mail className="h-4 w-4 mr-2" />
                  {testEmailMutation.isPending ? 'Testando...' : 'Testar Email'}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="label">Provedor de Email</label>
                  <select
                    value={localSettings.email.provider}
                    onChange={(e) => handleSettingChange('email', 'provider', e.target.value)}
                    className="input"
                  >
                    <option value="SMTP">SMTP</option>
                    <option value="SENDGRID">SendGrid</option>
                    <option value="MAILGUN">Mailgun</option>
                    <option value="SES">Amazon SES</option>
                  </select>
                </div>
                <div>
                  <label className="label">Email do Remetente</label>
                  <input
                    type="email"
                    value={localSettings.email.fromEmail}
                    onChange={(e) => handleSettingChange('email', 'fromEmail', e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Nome do Remetente</label>
                  <input
                    type="text"
                    value={localSettings.email.fromName}
                    onChange={(e) => handleSettingChange('email', 'fromName', e.target.value)}
                    className="input"
                  />
                </div>
              </div>

              {localSettings.email.provider === 'SMTP' && (
                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="label">Servidor SMTP</label>
                    <input
                      type="text"
                      value={localSettings.email.smtpHost || ''}
                      onChange={(e) => handleSettingChange('email', 'smtpHost', e.target.value)}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Porta SMTP</label>
                    <input
                      type="number"
                      value={localSettings.email.smtpPort || 587}
                      onChange={(e) => handleSettingChange('email', 'smtpPort', parseInt(e.target.value))}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Usuário SMTP</label>
                    <input
                      type="text"
                      value={localSettings.email.smtpUser || ''}
                      onChange={(e) => handleSettingChange('email', 'smtpUser', e.target.value)}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Senha SMTP</label>
                    <div className="relative">
                      <input
                        type={showPasswords ? 'text' : 'password'}
                        value={localSettings.email.smtpPassword || ''}
                        onChange={(e) => handleSettingChange('email', 'smtpPassword', e.target.value)}
                        className="input pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords(!showPasswords)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      >
                        {showPasswords ? (
                          <EyeOff className="h-4 w-4 text-gray-400" />
                        ) : (
                          <Eye className="h-4 w-4 text-gray-400" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={localSettings.email.testMode}
                    onChange={(e) => handleSettingChange('email', 'testMode', e.target.checked)}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Modo de teste</span>
                </label>
                <p className="mt-1 text-sm text-gray-500">
                  Emails serão salvos localmente em vez de serem enviados
                </p>
              </div>

              {testEmailMutation.isSuccess && (
                <div className="mt-4 bg-success-50 border border-success-200 rounded-md p-3">
                  <div className="flex">
                    <CheckCircle className="h-4 w-4 text-success-400 mt-0.5 mr-2" />
                    <p className="text-sm text-success-800">Email de teste enviado com sucesso!</p>
                  </div>
                </div>
              )}

              {testEmailMutation.isError && (
                <div className="mt-4 bg-danger-50 border border-danger-200 rounded-md p-3">
                  <div className="flex">
                    <AlertTriangle className="h-4 w-4 text-danger-400 mt-0.5 mr-2" />
                    <p className="text-sm text-danger-800">Erro ao enviar email de teste. Verifique as configurações.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Configurações de Notificações</h3>
            <div className="space-y-6">
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-3">Canais de Notificação</h4>
                <div className="space-y-3">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={localSettings.notifications.enableEmailNotifications}
                      onChange={(e) => handleSettingChange('notifications', 'enableEmailNotifications', e.target.checked)}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">Notificações por email</span>
                  </label>
                  
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={localSettings.notifications.enableWebhooks}
                      onChange={(e) => handleSettingChange('notifications', 'enableWebhooks', e.target.checked)}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">Webhooks</span>
                  </label>
                </div>
              </div>

              {localSettings.notifications.enableWebhooks && (
                <div>
                  <label className="label">URL do Webhook</label>
                  <input
                    type="url"
                    value={localSettings.notifications.webhookUrl || ''}
                    onChange={(e) => handleSettingChange('notifications', 'webhookUrl', e.target.value)}
                    className="input"
                    placeholder="https://exemplo.com/webhook"
                  />
                </div>
              )}

              <div>
                <h4 className="text-md font-medium text-gray-900 mb-3">Eventos de Notificação</h4>
                <div className="space-y-3">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={localSettings.notifications.notifyOnNewUser}
                      onChange={(e) => handleSettingChange('notifications', 'notifyOnNewUser', e.target.checked)}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">Novos usuários</span>
                  </label>
                  
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={localSettings.notifications.notifyOnPayment}
                      onChange={(e) => handleSettingChange('notifications', 'notifyOnPayment', e.target.checked)}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">Pagamentos realizados</span>
                  </label>
                  
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={localSettings.notifications.notifyOnError}
                      onChange={(e) => handleSettingChange('notifications', 'notifyOnError', e.target.checked)}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">Erros do sistema</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Other tabs can be added here following the same pattern */}
        {activeTab === 'appearance' && (
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Aparência e Branding</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="label">Tema</label>
                <select
                  value={localSettings.appearance.theme}
                  onChange={(e) => handleSettingChange('appearance', 'theme', e.target.value)}
                  className="input"
                >
                  <option value="light">Claro</option>
                  <option value="dark">Escuro</option>
                  <option value="auto">Automático</option>
                </select>
              </div>
              <div>
                <label className="label">Cor Primária</label>
                <input
                  type="color"
                  value={localSettings.appearance.primaryColor}
                  onChange={(e) => handleSettingChange('appearance', 'primaryColor', e.target.value)}
                  className="input h-10"
                />
              </div>
              <div>
                <label className="label">URL do Logo</label>
                <input
                  type="url"
                  value={localSettings.appearance.logoUrl || ''}
                  onChange={(e) => handleSettingChange('appearance', 'logoUrl', e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="label">URL do Favicon</label>
                <input
                  type="url"
                  value={localSettings.appearance.faviconUrl || ''}
                  onChange={(e) => handleSettingChange('appearance', 'faviconUrl', e.target.value)}
                  className="input"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}