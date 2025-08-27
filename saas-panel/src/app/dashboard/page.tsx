'use client'

import { useSession } from 'next-auth/react'
import { useQuery } from '@tanstack/react-query'
import { 
  KeyIcon, 
  CloudIcon, 
  TicketIcon, 
  CheckCircleIcon,
  AlertTriangleIcon,
  ClockIcon,
  CreditCardIcon
} from 'lucide-react'
import Link from 'next/link'

async function fetchDashboardStats() {
  const response = await fetch('/api/dashboard/stats')
  if (!response.ok) {
    throw new Error('Failed to fetch dashboard stats')
  }
  return response.json()
}

async function fetchRecentTickets() {
  const response = await fetch('/api/tickets?limit=3')
  if (!response.ok) {
    throw new Error('Failed to fetch tickets')
  }
  return response.json()
}

export default function DashboardPage() {
  const { data: session } = useSession()
  
  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: fetchDashboardStats,
    enabled: !!session
  })

  const { data: ticketsData, isLoading: ticketsLoading } = useQuery({
    queryKey: ['recent-tickets'],
    queryFn: fetchRecentTickets,
    enabled: !!session
  })

  const stats = [
    {
      name: 'Licenças Ativas',
      value: statsData?.licenses?.active || 0,
      total: statsData?.licenses?.total || 0,
      icon: KeyIcon,
      color: 'text-primary-600',
      bgColor: 'bg-primary-100',
      href: '/dashboard/licenses'
    },
    {
      name: 'Backups na Nuvem',
      value: statsData?.backups?.count || 0,
      total: statsData?.backups?.totalSize || '0 GB',
      icon: CloudIcon,
      color: 'text-success-600',
      bgColor: 'bg-success-100',
      href: '/dashboard/backups'
    },
    {
      name: 'Chamados Abertos',
      value: statsData?.tickets?.open || 0,
      total: statsData?.tickets?.total || 0,
      icon: TicketIcon,
      color: 'text-warning-600',
      bgColor: 'bg-warning-100',
      href: '/dashboard/tickets'
    }
  ]

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Bem-vindo, {session?.user.name}!
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Aqui está um resumo da sua conta MMOSinal
        </p>
      </div>

      {/* Subscription status */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-medium text-gray-900">Status da Assinatura</h3>
            <div className="mt-2 flex items-center space-x-4">
              {statsData?.licenses?.details?.length > 0 ? (
                <>
                  <span className="badge-success">
                    Plano {statsData.licenses.details[0].type}
                  </span>
                  <div className="flex items-center text-success-600">
                    <CheckCircleIcon className="h-5 w-5 mr-1" />
                    <span className="text-sm">
                      {statsData.licenses.details[0].status === 'ACTIVE' ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                  {statsData.licenses.details[0].validUntil && (
                    <span className="text-sm text-gray-500">
                      Válida até {new Date(statsData.licenses.details[0].validUntil).toLocaleDateString('pt-BR')}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <span className="badge-warning">
                    Sem Plano Ativo
                  </span>
                  <div className="flex items-center text-warning-600">
                    <AlertTriangleIcon className="h-5 w-5 mr-1" />
                    <span className="text-sm">Configure sua licença</span>
                  </div>
                </>
              )}
            </div>
          </div>
          <Link href="/dashboard/billing" className="btn-primary">
            <CreditCardIcon className="h-4 w-4 mr-2" />
            Gerenciar Assinatura
          </Link>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => (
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
                  {stat.total && (
                    <div className="ml-2 text-sm text-gray-500">
                      de {stat.total}
                    </div>
                  )}
                </dd>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent licenses */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Suas Licenças</h3>
            <Link href="/dashboard/licenses" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              Ver todas
            </Link>
          </div>
          <div className="space-y-3">
            {statsLoading ? (
              <div className="animate-pulse space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between py-2">
                    <div className="space-y-1">
                      <div className="h-4 bg-gray-200 rounded w-32"></div>
                      <div className="h-3 bg-gray-200 rounded w-20"></div>
                    </div>
                    <div className="h-6 bg-gray-200 rounded w-16"></div>
                  </div>
                ))}
              </div>
            ) : statsData?.licenses?.details?.length > 0 ? (
              statsData.licenses.details.slice(0, 3).map((license: any) => (
                <div key={license.id} className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      Licença {license.type}
                    </p>
                    <p className="text-xs text-gray-500">
                      {license.activations}/{license.maxDevices} ativações
                      {license.school && ` • ${license.school}`}
                    </p>
                  </div>
                  <span className={`badge-${license.status === 'ACTIVE' ? 'success' : 'warning'}`}>
                    {license.status === 'ACTIVE' ? 'Ativa' : license.status}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center py-4">
                <KeyIcon className="mx-auto h-8 w-8 text-gray-400" />
                <p className="mt-2 text-sm text-gray-500">Nenhuma licença encontrada</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent tickets */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Chamados Recentes</h3>
            <Link href="/dashboard/tickets" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              Ver todos
            </Link>
          </div>
          <div className="space-y-3">
            {ticketsLoading ? (
              <div className="animate-pulse space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between py-2">
                    <div className="space-y-1">
                      <div className="h-4 bg-gray-200 rounded w-48"></div>
                      <div className="h-3 bg-gray-200 rounded w-20"></div>
                    </div>
                    <div className="h-6 bg-gray-200 rounded w-16"></div>
                  </div>
                ))}
              </div>
            ) : ticketsData?.tickets?.length > 0 ? (
              ticketsData.tickets.slice(0, 3).map((ticket: any) => (
                <Link 
                  key={ticket.id} 
                  href={`/dashboard/tickets/${ticket.id}`}
                  className="flex items-center justify-between py-2 hover:bg-gray-50 rounded px-2 -mx-2"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {ticket.title}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(ticket.createdAt).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <span className={`badge-${
                    ticket.status === 'OPEN' ? 'warning' : 
                    ticket.status === 'RESOLVED' ? 'success' : 'secondary'
                  }`}>
                    {ticket.status === 'OPEN' ? 'Aberto' : 
                     ticket.status === 'RESOLVED' ? 'Resolvido' : 
                     ticket.status === 'CLOSED' ? 'Fechado' : ticket.status}
                  </span>
                </Link>
              ))
            ) : (
              <div className="text-center py-4">
                <TicketIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">Nenhum chamado</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Você não possui chamados abertos.
                </p>
                <div className="mt-6">
                  <Link href="/dashboard/tickets/new" className="btn-primary btn-sm">
                    Abrir Chamado
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Ações Rápidas</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link href="/dashboard/licenses/activate" className="btn-primary">
            <KeyIcon className="h-4 w-4 mr-2" />
            Ativar Licença
          </Link>
          <Link href="/dashboard/backups" className="btn-secondary">
            <CloudIcon className="h-4 w-4 mr-2" />
            Ver Backups
          </Link>
          <Link href="/dashboard/tickets/new" className="btn-secondary">
            <TicketIcon className="h-4 w-4 mr-2" />
            Abrir Chamado
          </Link>
          <Link href="/dashboard/billing" className="btn-secondary">
            <CreditCardIcon className="h-4 w-4 mr-2" />
            Faturas
          </Link>
        </div>
      </div>
    </div>
  )
}