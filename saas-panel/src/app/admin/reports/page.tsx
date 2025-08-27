'use client'

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { 
  BarChart3,
  PieChart,
  TrendingUp,
  Users,
  CreditCard,
  Download,
  Calendar,
  Filter,
  Eye,
  FileText,
  Activity,
  Clock,
  Target,
  ArrowUp,
  ArrowDown
} from 'lucide-react'

interface ReportData {
  userMetrics: {
    totalUsers: number
    activeUsers: number
    newUsers: number
    churnRate: number
    userGrowthRate: number
  }
  licenseMetrics: {
    totalLicenses: number
    activeLicenses: number
    expiredLicenses: number
    revenueByLicense: Array<{
      type: string
      revenue: number
      count: number
    }>
  }
  paymentMetrics: {
    totalRevenue: number
    monthlyRevenue: number
    averageTransaction: number
    successRate: number
    revenueGrowth: number
  }
  supportMetrics: {
    totalTickets: number
    openTickets: number
    averageResolutionTime: number
    satisfactionRate: number
  }
  systemMetrics: {
    totalBackups: number
    storageUsage: number
    uptime: number
    apiCalls: number
  }
}

interface ChartData {
  labels: string[]
  datasets: Array<{
    label: string
    data: number[]
    backgroundColor?: string
    borderColor?: string
  }>
}

const fetchReportData = async (period: string): Promise<ReportData> => {
  const response = await fetch(`/api/admin/reports?period=${period}`)
  if (!response.ok) {
    throw new Error('Failed to fetch report data')
  }
  return response.json()
}

const fetchChartData = async (type: string, period: string): Promise<ChartData> => {
  const response = await fetch(`/api/admin/reports/charts/${type}?period=${period}`)
  if (!response.ok) {
    throw new Error('Failed to fetch chart data')
  }
  return response.json()
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(amount)
}

const formatPercent = (value: number) => {
  return `${value.toFixed(1)}%`
}

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export default function AdminReportsPage() {
  const [selectedPeriod, setSelectedPeriod] = useState('30d')
  const [activeTab, setActiveTab] = useState('overview')

  const { data: reportData, isLoading, error } = useQuery({
    queryKey: ['admin-reports', selectedPeriod],
    queryFn: () => fetchReportData(selectedPeriod),
    refetchInterval: 300000 // 5 minutes
  })

  const tabs = [
    { id: 'overview', name: 'Visão Geral', icon: BarChart3 },
    { id: 'users', name: 'Usuários', icon: Users },
    { id: 'revenue', name: 'Receita', icon: CreditCard },
    { id: 'support', name: 'Suporte', icon: FileText },
    { id: 'system', name: 'Sistema', icon: Activity }
  ]

  const periods = [
    { value: '7d', label: 'Últimos 7 dias' },
    { value: '30d', label: 'Últimos 30 dias' },
    { value: '90d', label: 'Últimos 90 dias' },
    { value: '1y', label: 'Último ano' }
  ]

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-danger-600 mb-4">Erro ao carregar relatórios</div>
        <button 
          onClick={() => window.location.reload()} 
          className="btn-primary"
        >
          Tentar novamente
        </button>
      </div>
    )
  }

  const renderMetricCard = (
    title: string,
    value: string | number,
    change: number | undefined,
    icon: any,
    color: string = 'primary'
  ) => {
    const Icon = icon
    const changeColor = change && change > 0 ? 'text-success-600' : 'text-danger-600'
    const ChangeIcon = change && change > 0 ? ArrowUp : ArrowDown
    
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <div className={`h-8 w-8 bg-${color}-100 rounded-md flex items-center justify-center`}>
              <Icon className={`h-4 w-4 text-${color}-600`} />
            </div>
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-medium text-gray-900">{title}</p>
            <div className="flex items-center">
              <p className="text-lg font-semibold text-gray-900">{value}</p>
              {change !== undefined && (
                <div className={`ml-2 flex items-center ${changeColor}`}>
                  <ChangeIcon className="h-3 w-3 mr-1" />
                  <span className="text-sm font-medium">{Math.abs(change).toFixed(1)}%</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Relatórios</h1>
          <p className="mt-1 text-sm text-gray-500">
            Análise detalhada do desempenho da plataforma
          </p>
        </div>
        <div className="flex space-x-3">
          <button className="btn-secondary btn-sm flex items-center">
            <Download className="h-4 w-4 mr-2" />
            Exportar PDF
          </button>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500 text-sm"
          >
            {periods.map(period => (
              <option key={period.value} value={period.value}>
                {period.label}
              </option>
            ))}
          </select>
        </div>
      </div>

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

      {/* Content */}
      {reportData && (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Key Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {renderMetricCard(
                  'Usuários Ativos',
                  reportData.userMetrics.activeUsers.toLocaleString(),
                  reportData.userMetrics.userGrowthRate,
                  Users,
                  'primary'
                )}
                {renderMetricCard(
                  'Receita Mensal',
                  formatCurrency(reportData.paymentMetrics.monthlyRevenue),
                  reportData.paymentMetrics.revenueGrowth,
                  CreditCard,
                  'success'
                )}
                {renderMetricCard(
                  'Licenças Ativas',
                  reportData.licenseMetrics.activeLicenses.toLocaleString(),
                  undefined,
                  Target,
                  'warning'
                )}
                {renderMetricCard(
                  'Taxa de Sucesso',
                  formatPercent(reportData.paymentMetrics.successRate),
                  undefined,
                  TrendingUp,
                  'primary'
                )}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Revenue Chart Placeholder */}
                <div className="card">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Receita por Mês
                  </h3>
                  <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
                    <div className="text-center text-gray-500">
                      <BarChart3 className="h-12 w-12 mx-auto mb-2" />
                      <p>Gráfico de receita em desenvolvimento</p>
                    </div>
                  </div>
                </div>

                {/* User Growth Chart Placeholder */}
                <div className="card">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Crescimento de Usuários
                  </h3>
                  <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
                    <div className="text-center text-gray-500">
                      <PieChart className="h-12 w-12 mx-auto mb-2" />
                      <p>Gráfico de usuários em desenvolvimento</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {renderMetricCard(
                  'Total de Usuários',
                  reportData.userMetrics.totalUsers.toLocaleString(),
                  undefined,
                  Users
                )}
                {renderMetricCard(
                  'Usuários Ativos',
                  reportData.userMetrics.activeUsers.toLocaleString(),
                  undefined,
                  Activity,
                  'success'
                )}
                {renderMetricCard(
                  'Novos Usuários',
                  reportData.userMetrics.newUsers.toLocaleString(),
                  reportData.userMetrics.userGrowthRate,
                  TrendingUp,
                  'primary'
                )}
                {renderMetricCard(
                  'Taxa de Churn',
                  formatPercent(reportData.userMetrics.churnRate),
                  undefined,
                  ArrowDown,
                  'danger'
                )}
              </div>

              {/* User Activity Chart */}
              <div className="card">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Atividade de Usuários
                </h3>
                <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
                  <div className="text-center text-gray-500">
                    <BarChart3 className="h-12 w-12 mx-auto mb-2" />
                    <p>Gráfico de atividade em desenvolvimento</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'revenue' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {renderMetricCard(
                  'Receita Total',
                  formatCurrency(reportData.paymentMetrics.totalRevenue),
                  undefined,
                  CreditCard,
                  'success'
                )}
                {renderMetricCard(
                  'Receita Mensal',
                  formatCurrency(reportData.paymentMetrics.monthlyRevenue),
                  reportData.paymentMetrics.revenueGrowth,
                  TrendingUp,
                  'primary'
                )}
                {renderMetricCard(
                  'Transação Média',
                  formatCurrency(reportData.paymentMetrics.averageTransaction),
                  undefined,
                  Target,
                  'warning'
                )}
                {renderMetricCard(
                  'Taxa de Sucesso',
                  formatPercent(reportData.paymentMetrics.successRate),
                  undefined,
                  TrendingUp,
                  'success'
                )}
              </div>

              {/* Revenue by License Type */}
              <div className="card">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Receita por Tipo de Licença
                </h3>
                <div className="space-y-3">
                  {reportData.licenseMetrics.revenueByLicense.map((item, index) => (
                    <div key={index} className="flex items-center justify-between py-2">
                      <div>
                        <span className="text-sm font-medium text-gray-900">{item.type}</span>
                        <span className="text-sm text-gray-500 ml-2">({item.count} licenças)</span>
                      </div>
                      <span className="text-sm font-semibold text-gray-900">
                        {formatCurrency(item.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'support' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {renderMetricCard(
                  'Total de Chamados',
                  reportData.supportMetrics.totalTickets.toLocaleString(),
                  undefined,
                  FileText
                )}
                {renderMetricCard(
                  'Chamados Abertos',
                  reportData.supportMetrics.openTickets.toLocaleString(),
                  undefined,
                  Clock,
                  'warning'
                )}
                {renderMetricCard(
                  'Tempo de Resolução',
                  `${reportData.supportMetrics.averageResolutionTime}h`,
                  undefined,
                  Activity,
                  'primary'
                )}
                {renderMetricCard(
                  'Taxa de Satisfação',
                  formatPercent(reportData.supportMetrics.satisfactionRate),
                  undefined,
                  TrendingUp,
                  'success'
                )}
              </div>
            </div>
          )}

          {activeTab === 'system' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {renderMetricCard(
                  'Total de Backups',
                  reportData.systemMetrics.totalBackups.toLocaleString(),
                  undefined,
                  Activity
                )}
                {renderMetricCard(
                  'Armazenamento',
                  formatBytes(reportData.systemMetrics.storageUsage),
                  undefined,
                  Target,
                  'warning'
                )}
                {renderMetricCard(
                  'Uptime',
                  formatPercent(reportData.systemMetrics.uptime),
                  undefined,
                  TrendingUp,
                  'success'
                )}
                {renderMetricCard(
                  'Chamadas API',
                  reportData.systemMetrics.apiCalls.toLocaleString(),
                  undefined,
                  BarChart3,
                  'primary'
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}