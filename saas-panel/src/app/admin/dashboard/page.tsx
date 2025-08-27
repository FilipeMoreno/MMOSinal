'use client'

import { useQuery } from '@tanstack/react-query'
import { 
  Users as UsersIcon, 
  Key as KeyIcon, 
  Cloud as CloudIcon, 
  Ticket as TicketIcon, 
  CreditCard as CreditCardIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  AlertTriangle as AlertTriangleIcon,
  CheckCircle as CheckCircleIcon,
  XCircle as XCircleIcon,
  Settings,
} from 'lucide-react'
import Link from 'next/link'

interface AdminStats {
  users: {
    total: number
    active: number
    trial: number
    paid: number
    growth: number
  }
  licenses: {
    total: number
    active: number
    expired: number
    expiringSoon: number
    growth: number
  }
  revenue: {
    monthly: number
    growth: number
    mrr: number
  }
  support: {
    openTickets: number
    resolvedToday: number
    avgResponseTime: string
  }
  system: {
    uptime: number
    backups: number
    storageUsed: string
  }
  recentActivity: Array<{
    id: string
    type: string
    message: string
    timestamp: string
    severity: string
  }>
}

const fetchAdminStats = async (): Promise<AdminStats> => {
  const response = await fetch('/api/admin/stats')
  if (!response.ok) {
    throw new Error('Failed to fetch admin stats')
  }
  return response.json()
}

const getSeverityColor = (severity: string) => {
  switch (severity) {
    case 'success':
      return 'text-success-600'
    case 'warning':
      return 'text-warning-600'
    case 'error':
      return 'text-danger-600'
    default:
      return 'text-gray-600'
  }
}

const getSeverityIcon = (severity: string) => {
  switch (severity) {
    case 'success':
      return CheckCircleIcon
    case 'warning':
      return AlertTriangleIcon
    case 'error':
      return XCircleIcon
    default:
      return CheckCircleIcon
  }
}

export default function AdminDashboardPage() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: fetchAdminStats,
    refetchInterval: 30000 // Refetch every 30 seconds
  })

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
        <div className="text-danger-600 mb-4">Erro ao carregar dados do dashboard</div>
        <button 
          onClick={() => window.location.reload()} 
          className="btn-primary"
        >
          Tentar novamente
        </button>
      </div>
    )
  }

  if (!stats) return null

  const mainStats = [
    {
      name: 'Usuários Totais',
      value: stats.users.total.toLocaleString(),
      subValue: `${stats.users.active} ativos`,
      icon: UsersIcon,
      color: 'text-primary-600',
      bgColor: 'bg-primary-100',
      growth: stats.users.growth,
      href: '/admin/users'
    },
    {
      name: 'Licenças',
      value: stats.licenses.total.toLocaleString(),
      subValue: `${stats.licenses.active} ativas`,
      icon: KeyIcon,
      color: 'text-success-600',
      bgColor: 'bg-success-100',
      growth: stats.licenses.growth,
      href: '/admin/licenses'
    },
    {
      name: 'Receita Mensal',
      value: `R$ ${stats.revenue.monthly.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
      subValue: 'MRR',
      icon: CreditCardIcon,
      color: 'text-warning-600',
      bgColor: 'bg-warning-100',
      growth: stats.revenue.growth,
      href: '/admin/payments'
    },
    {
      name: 'Chamados Abertos',
      value: stats.support.openTickets.toString(),
      subValue: `${stats.support.resolvedToday} resolvidos hoje`,
      icon: TicketIcon,
      color: 'text-danger-600',
      bgColor: 'bg-danger-100',
      growth: -12.3,
      href: '/admin/tickets'
    }
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Dashboard Administrativo
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Visão geral do sistema MMOSinal SaaS
        </p>
      </div>

      {/* Main stats */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {mainStats.map((stat) => (
          <Link key={stat.name} href={stat.href} className="card hover:shadow-md transition-shadow">
            <div className="flex items-center">
              <div className={`flex-shrink-0 rounded-md p-3 ${stat.bgColor}`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
              <div className="ml-4 flex-1">
                <dt className="text-sm font-medium text-gray-500 truncate">
                  {stat.name}
                </dt>
                <dd className="flex items-baseline">
                  <div className="text-2xl font-semibold text-gray-900">
                    {stat.value}
                  </div>
                  <div className="ml-2 flex items-center text-sm">
                    {stat.growth > 0 ? (
                      <TrendingUpIcon className="h-4 w-4 text-success-600 mr-1" />
                    ) : (
                      <TrendingDownIcon className="h-4 w-4 text-danger-600 mr-1" />
                    )}
                    <span className={stat.growth > 0 ? 'text-success-600' : 'text-danger-600'}>
                      {Math.abs(stat.growth)}%
                    </span>
                  </div>
                </dd>
                <p className="text-xs text-gray-500 mt-1">
                  {stat.subValue}
                </p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System health */}
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Saúde do Sistema</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Uptime</span>
              <span className="text-sm font-medium text-success-600">{stats.system.uptime}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Backups na Nuvem</span>
              <span className="text-sm font-medium text-gray-900">{stats.system.backups}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Armazenamento Usado</span>
              <span className="text-sm font-medium text-gray-900">{stats.system.storageUsed}</span>
            </div>
          </div>
        </div>

        {/* License insights */}
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Licenças</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Expirando em 30 dias</span>
              <span className="text-sm font-medium text-warning-600">{stats.licenses.expiringSoon}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Já Expiradas</span>
              <span className="text-sm font-medium text-danger-600">{stats.licenses.expired}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Taxa de Renovação</span>
              <span className="text-sm font-medium text-success-600">94.2%</span>
            </div>
          </div>
          <div className="mt-4">
            <Link href="/admin/licenses?status=expiring" className="btn-primary btn-sm w-full">
              Gerenciar Expirações
            </Link>
          </div>
        </div>

        {/* Support metrics */}
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Suporte</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Tempo Médio de Resposta</span>
              <span className="text-sm font-medium text-gray-900">{stats.support.avgResponseTime}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Satisfação do Cliente</span>
              <span className="text-sm font-medium text-success-600">4.8/5</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Primeira Resolução</span>
              <span className="text-sm font-medium text-gray-900">87%</span>
            </div>
          </div>
          <div className="mt-4">
            <Link href="/admin/tickets" className="btn-primary btn-sm w-full">
              Ver Chamados
            </Link>
          </div>
        </div>
      </div>

      {/* Recent activity and alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent activity */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Atividade Recente</h3>
            <Link href="/admin/audit" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              Ver todas
            </Link>
          </div>
          <div className="space-y-3">
            {stats.recentActivity.map((activity) => {
              const SeverityIcon = getSeverityIcon(activity.severity)
              return (
                <div key={activity.id} className="flex items-start space-x-3">
                  <SeverityIcon className={`h-5 w-5 mt-0.5 ${getSeverityColor(activity.severity)}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900">{activity.message}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(activity.timestamp).toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* System alerts */}
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Alertas do Sistema</h3>
          <div className="space-y-3">
            <div className="flex items-center p-3 bg-warning-50 rounded-md">
              <AlertTriangleIcon className="h-5 w-5 text-warning-600 mr-3" />
              <div className="flex-1">
                <p className="text-sm font-medium text-warning-800">
                  {stats.licenses.expiringSoon} licenças expirando em 30 dias
                </p>
                <p className="text-xs text-warning-600">
                  Contate os usuários para renovação
                </p>
              </div>
            </div>
            
            <div className="flex items-center p-3 bg-danger-50 rounded-md">
              <XCircleIcon className="h-5 w-5 text-danger-600 mr-3" />
              <div className="flex-1">
                <p className="text-sm font-medium text-danger-800">
                  Uso de armazenamento acima de 80%
                </p>
                <p className="text-xs text-danger-600">
                  Considere expandir o plano de armazenamento
                </p>
              </div>
            </div>

            <div className="flex items-center p-3 bg-success-50 rounded-md">
              <CheckCircleIcon className="h-5 w-5 text-success-600 mr-3" />
              <div className="flex-1">
                <p className="text-sm font-medium text-success-800">
                  Backup automático concluído
                </p>
                <p className="text-xs text-success-600">
                  Todos os dados foram salvos com sucesso
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Ações Rápidas</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link href="/admin/licenses/create" className="btn-primary">
            <KeyIcon className="h-4 w-4 mr-2" />
            Criar Licença
          </Link>
          <Link href="/admin/users/create" className="btn-secondary">
            <UsersIcon className="h-4 w-4 mr-2" />
            Adicionar Usuário
          </Link>
          <Link href="/admin/reports" className="btn-secondary">
            <TrendingUpIcon className="h-4 w-4 mr-2" />
            Gerar Relatório
          </Link>
          <Link href="/admin/settings" className="btn-secondary">
            <Settings className="h-4 w-4 mr-2" />
            Configurações
          </Link>
        </div>
      </div>
    </div>
  )
}