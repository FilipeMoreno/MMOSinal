'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { 
  Shield,
  AlertTriangle,
  Lock,
  Eye,
  EyeOff,
  Key,
  Activity,
  Globe,
  Clock,
  Ban,
  CheckCircle,
  XCircle,
  RefreshCw,
  Download,
  Filter,
  Search,
  Calendar,
  User,
  Monitor
} from 'lucide-react'

interface SecurityEvent {
  id: string
  type: 'LOGIN' | 'LOGOUT' | 'FAILED_LOGIN' | 'PASSWORD_CHANGE' | 'PERMISSION_CHANGE' | 'API_ACCESS' | 'SUSPICIOUS_ACTIVITY'
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  userId?: string
  userEmail?: string
  ipAddress: string
  userAgent: string
  location?: string
  description: string
  metadata?: Record<string, any>
  createdAt: string
}

interface SecuritySettings {
  passwordPolicy: {
    minLength: number
    requireUppercase: boolean
    requireLowercase: boolean
    requireNumbers: boolean
    requireSymbols: boolean
    maxAge: number
  }
  loginSecurity: {
    maxFailedAttempts: number
    lockoutDuration: number
    requireTwoFactor: boolean
    sessionTimeout: number
  }
  apiSecurity: {
    rateLimitPerMinute: number
    requireApiKey: boolean
    allowedOrigins: string[]
  }
  monitoring: {
    logRetentionDays: number
    enableRealTimeAlerts: boolean
    suspiciousActivityThreshold: number
  }
}

interface SecurityStats {
  totalEvents: number
  criticalEvents: number
  failedLogins: number
  blockedIPs: number
  activeSessions: number
  vulnerabilities: number
}

const fetchSecurityEvents = async (filters: {
  search?: string
  type?: string
  severity?: string
  dateRange?: string
}): Promise<SecurityEvent[]> => {
  const params = new URLSearchParams()
  if (filters.search) params.append('search', filters.search)
  if (filters.type && filters.type !== 'all') params.append('type', filters.type)
  if (filters.severity && filters.severity !== 'all') params.append('severity', filters.severity)
  if (filters.dateRange && filters.dateRange !== 'all') params.append('dateRange', filters.dateRange)
  
  const response = await fetch(`/api/admin/security/events?${params.toString()}`)
  if (!response.ok) {
    throw new Error('Failed to fetch security events')
  }
  return response.json()
}

const fetchSecurityStats = async (): Promise<SecurityStats> => {
  const response = await fetch('/api/admin/security/stats')
  if (!response.ok) {
    throw new Error('Failed to fetch security stats')
  }
  return response.json()
}

const fetchSecuritySettings = async (): Promise<SecuritySettings> => {
  const response = await fetch('/api/admin/security/settings')
  if (!response.ok) {
    throw new Error('Failed to fetch security settings')
  }
  return response.json()
}

const updateSecuritySettings = async (settings: Partial<SecuritySettings>): Promise<void> => {
  const response = await fetch('/api/admin/security/settings', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings)
  })
  
  if (!response.ok) {
    throw new Error('Failed to update security settings')
  }
}

const getSeverityColor = (severity: string) => {
  switch (severity) {
    case 'CRITICAL':
      return 'bg-danger-100 text-danger-800 border-danger-200'
    case 'HIGH':
      return 'bg-orange-100 text-orange-800 border-orange-200'
    case 'MEDIUM':
      return 'bg-warning-100 text-warning-800 border-warning-200'
    case 'LOW':
      return 'bg-gray-100 text-gray-800 border-gray-200'
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200'
  }
}

const getTypeIcon = (type: string) => {
  switch (type) {
    case 'LOGIN':
    case 'LOGOUT':
      return CheckCircle
    case 'FAILED_LOGIN':
      return XCircle
    case 'PASSWORD_CHANGE':
      return Key
    case 'PERMISSION_CHANGE':
      return Shield
    case 'API_ACCESS':
      return Globe
    case 'SUSPICIOUS_ACTIVITY':
      return AlertTriangle
    default:
      return Activity
  }
}

const getTimeAgo = (dateString: string) => {
  const date = new Date(dateString)
  const now = new Date()
  const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
  
  if (diffInMinutes < 1) return 'Agora'
  if (diffInMinutes < 60) return `${diffInMinutes} min atrás`
  
  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) return `${diffInHours}h atrás`
  
  const diffInDays = Math.floor(diffInHours / 24)
  return `${diffInDays} dias atrás`
}

export default function AdminSecurityPage() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('events')
  const [filters, setFilters] = useState({
    search: '',
    type: 'all',
    severity: 'all',
    dateRange: '7d'
  })
  const [settingsChanged, setSettingsChanged] = useState(false)

  const { data: events = [], isLoading: eventsLoading } = useQuery({
    queryKey: ['security-events', filters],
    queryFn: () => fetchSecurityEvents(filters),
    refetchInterval: 30000
  })

  const { data: stats } = useQuery({
    queryKey: ['security-stats'],
    queryFn: fetchSecurityStats,
    refetchInterval: 60000
  })

  const { data: settings } = useQuery({
    queryKey: ['security-settings'],
    queryFn: fetchSecuritySettings
  })

  const settingsMutation = useMutation({
    mutationFn: updateSecuritySettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['security-settings'] })
      setSettingsChanged(false)
    }
  })

  const tabs = [
    { id: 'events', name: 'Eventos de Segurança', icon: Activity },
    { id: 'settings', name: 'Configurações', icon: Shield },
    { id: 'monitoring', name: 'Monitoramento', icon: Eye }
  ]

  const eventTypes = [
    { value: 'all', label: 'Todos os eventos' },
    { value: 'LOGIN', label: 'Login' },
    { value: 'LOGOUT', label: 'Logout' },
    { value: 'FAILED_LOGIN', label: 'Login falhado' },
    { value: 'PASSWORD_CHANGE', label: 'Mudança de senha' },
    { value: 'PERMISSION_CHANGE', label: 'Mudança de permissões' },
    { value: 'API_ACCESS', label: 'Acesso à API' },
    { value: 'SUSPICIOUS_ACTIVITY', label: 'Atividade suspeita' }
  ]

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Shield className="h-8 w-8 mr-3 text-primary-600" />
            Central de Segurança
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitore e configure a segurança da plataforma
          </p>
        </div>
        <div className="flex space-x-3">
          <button className="btn-secondary btn-sm flex items-center">
            <Download className="h-4 w-4 mr-2" />
            Exportar Log
          </button>
          <button className="btn-primary btn-sm flex items-center">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </button>
        </div>
      </div>

      {/* Security Overview Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-primary-100 rounded-md flex items-center justify-center">
                  <Activity className="h-4 w-4 text-primary-600" />
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Total Eventos</p>
                <p className="text-lg font-semibold text-gray-900">{stats.totalEvents}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-danger-100 rounded-md flex items-center justify-center">
                  <AlertTriangle className="h-4 w-4 text-danger-600" />
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Críticos</p>
                <p className="text-lg font-semibold text-gray-900">{stats.criticalEvents}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-warning-100 rounded-md flex items-center justify-center">
                  <XCircle className="h-4 w-4 text-warning-600" />
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Logins Falhados</p>
                <p className="text-lg font-semibold text-gray-900">{stats.failedLogins}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-danger-100 rounded-md flex items-center justify-center">
                  <Ban className="h-4 w-4 text-danger-600" />
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">IPs Bloqueados</p>
                <p className="text-lg font-semibold text-gray-900">{stats.blockedIPs}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-success-100 rounded-md flex items-center justify-center">
                  <User className="h-4 w-4 text-success-600" />
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Sessões Ativas</p>
                <p className="text-lg font-semibold text-gray-900">{stats.activeSessions}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-orange-100 rounded-md flex items-center justify-center">
                  <AlertTriangle className="h-4 w-4 text-orange-600" />
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Vulnerabilidades</p>
                <p className="text-lg font-semibold text-gray-900">{stats.vulnerabilities}</p>
              </div>
            </div>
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
      {activeTab === 'events' && (
        <div className="space-y-6">
          {/* Filters */}
          <div className="card">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar por usuário, IP ou descrição..."
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
              
              <div className="flex items-center gap-4">
                <select
                  value={filters.type}
                  onChange={(e) => handleFilterChange('type', e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                >
                  {eventTypes.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>

                <select
                  value={filters.severity}
                  onChange={(e) => handleFilterChange('severity', e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="all">Todas as severidades</option>
                  <option value="CRITICAL">Crítico</option>
                  <option value="HIGH">Alto</option>
                  <option value="MEDIUM">Médio</option>
                  <option value="LOW">Baixo</option>
                </select>

                <select
                  value={filters.dateRange}
                  onChange={(e) => handleFilterChange('dateRange', e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="1d">Último dia</option>
                  <option value="7d">Últimos 7 dias</option>
                  <option value="30d">Últimos 30 dias</option>
                  <option value="90d">Últimos 90 dias</option>
                </select>
              </div>
            </div>
          </div>

          {/* Events List */}
          <div className="card overflow-hidden">
            {eventsLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {events.map((event) => {
                  const TypeIcon = getTypeIcon(event.type)
                  
                  return (
                    <div key={event.id} className="p-6 hover:bg-gray-50">
                      <div className="flex items-start">
                        <div className="flex-shrink-0">
                          <TypeIcon className={`h-5 w-5 ${
                            event.severity === 'CRITICAL' ? 'text-danger-500' :
                            event.severity === 'HIGH' ? 'text-orange-500' :
                            event.severity === 'MEDIUM' ? 'text-warning-500' : 'text-gray-500'
                          }`} />
                        </div>
                        <div className="ml-3 flex-1">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <h3 className="text-sm font-medium text-gray-900">
                                {event.description}
                              </h3>
                              <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getSeverityColor(event.severity)}`}>
                                {event.severity}
                              </span>
                            </div>
                            <time className="text-sm text-gray-500 flex items-center">
                              <Clock className="h-3 w-3 mr-1" />
                              {getTimeAgo(event.createdAt)}
                            </time>
                          </div>
                          
                          <div className="mt-2 flex items-center space-x-4 text-sm text-gray-500">
                            {event.userEmail && (
                              <div className="flex items-center">
                                <User className="h-3 w-3 mr-1" />
                                {event.userEmail}
                              </div>
                            )}
                            <div className="flex items-center">
                              <Globe className="h-3 w-3 mr-1" />
                              {event.ipAddress}
                            </div>
                            {event.location && (
                              <div className="flex items-center">
                                <Monitor className="h-3 w-3 mr-1" />
                                {event.location}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
                
                {events.length === 0 && (
                  <div className="text-center py-12">
                    <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-sm font-medium text-gray-900 mb-2">Nenhum evento encontrado</h3>
                    <p className="text-sm text-gray-500">
                      Tente ajustar os filtros para encontrar eventos de segurança.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'settings' && settings && (
        <div className="space-y-6">
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Política de Senhas</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="label">Comprimento mínimo</label>
                <input
                  type="number"
                  value={settings.passwordPolicy.minLength}
                  onChange={(e) => setSettingsChanged(true)}
                  className="input"
                  min="6"
                  max="50"
                />
              </div>
              <div>
                <label className="label">Validade máxima (dias)</label>
                <input
                  type="number"
                  value={settings.passwordPolicy.maxAge}
                  onChange={(e) => setSettingsChanged(true)}
                  className="input"
                  min="30"
                  max="365"
                />
              </div>
            </div>
            
            <div className="mt-4 space-y-3">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={settings.passwordPolicy.requireUppercase}
                  onChange={(e) => setSettingsChanged(true)}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="ml-2 text-sm text-gray-700">Requer letras maiúsculas</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={settings.passwordPolicy.requireNumbers}
                  onChange={(e) => setSettingsChanged(true)}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="ml-2 text-sm text-gray-700">Requer números</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={settings.passwordPolicy.requireSymbols}
                  onChange={(e) => setSettingsChanged(true)}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="ml-2 text-sm text-gray-700">Requer símbolos</span>
              </label>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Segurança de Login</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="label">Máximo tentativas falhadas</label>
                <input
                  type="number"
                  value={settings.loginSecurity.maxFailedAttempts}
                  onChange={(e) => setSettingsChanged(true)}
                  className="input"
                  min="3"
                  max="10"
                />
              </div>
              <div>
                <label className="label">Duração do bloqueio (minutos)</label>
                <input
                  type="number"
                  value={settings.loginSecurity.lockoutDuration}
                  onChange={(e) => setSettingsChanged(true)}
                  className="input"
                  min="5"
                  max="1440"
                />
              </div>
            </div>
          </div>

          {settingsChanged && (
            <div className="flex justify-end space-x-3">
              <button 
                onClick={() => setSettingsChanged(false)}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button 
                onClick={() => settingsMutation.mutate(settings)}
                className="btn-primary"
                disabled={settingsMutation.isPending}
              >
                {settingsMutation.isPending ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'monitoring' && (
        <div className="space-y-6">
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Status do Sistema em Tempo Real
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-success-100 rounded-full mb-4">
                  <CheckCircle className="w-8 h-8 text-success-600" />
                </div>
                <h4 className="text-lg font-medium text-gray-900">Sistema Online</h4>
                <p className="text-sm text-gray-500">Uptime: 99.9%</p>
              </div>
              
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-warning-100 rounded-full mb-4">
                  <Activity className="w-8 h-8 text-warning-600" />
                </div>
                <h4 className="text-lg font-medium text-gray-900">Monitoramento Ativo</h4>
                <p className="text-sm text-gray-500">24/7 vigilância</p>
              </div>
              
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
                  <Shield className="w-8 h-8 text-primary-600" />
                </div>
                <h4 className="text-lg font-medium text-gray-900">Proteção Ativa</h4>
                <p className="text-sm text-gray-500">Firewall operacional</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}