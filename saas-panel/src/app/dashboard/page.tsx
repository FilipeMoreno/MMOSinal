'use client'

import { useSession } from 'next-auth/react'
import { useQuery } from '@tanstack/react-query'
import { 
  KeyIcon, 
  CloudIcon, 
  TicketIcon, 
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  CreditCardIcon
} from 'lucide-react'
import Link from 'next/link'

// Temporary mock data - will be replaced with API calls
const mockData = {
  user: {
    plan: 'Professional',
    trialEndsAt: '2024-02-15',
    subscriptionStatus: 'active'
  },
  licenses: [
    {
      id: '1',
      key: 'MM-XXXX-XXXX-XXXX',
      status: 'active',
      activations: 1,
      maxActivations: 3,
      expiresAt: '2024-12-31'
    }
  ],
  backups: {
    count: 12,
    lastBackup: '2024-01-20T10:30:00Z',
    totalSize: '2.4 GB'
  },
  tickets: [
    {
      id: '1',
      subject: 'Problema com ativação de licença',
      status: 'open',
      priority: 'medium',
      createdAt: '2024-01-19T14:30:00Z'
    }
  ]
}

export default function DashboardPage() {
  const { data: session } = useSession()

  const stats = [
    {
      name: 'Licenças Ativas',
      value: mockData.licenses.filter(l => l.status === 'active').length,
      total: mockData.licenses.length,
      icon: KeyIcon,
      color: 'text-primary-600',
      bgColor: 'bg-primary-100',
      href: '/dashboard/licenses'
    },
    {
      name: 'Backups na Nuvem',
      value: mockData.backups.count,
      total: mockData.backups.totalSize,
      icon: CloudIcon,
      color: 'text-success-600',
      bgColor: 'bg-success-100',
      href: '/dashboard/backups'
    },
    {
      name: 'Chamados Abertos',
      value: mockData.tickets.filter(t => t.status === 'open').length,
      total: mockData.tickets.length,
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
              <span className="badge-success">
                Plano {mockData.user.plan}
              </span>
              {mockData.user.subscriptionStatus === 'active' ? (
                <div className="flex items-center text-success-600">
                  <CheckCircleIcon className="h-5 w-5 mr-1" />
                  <span className="text-sm">Ativo</span>
                </div>
              ) : (
                <div className="flex items-center text-warning-600">
                  <ExclamationTriangleIcon className="h-5 w-5 mr-1" />
                  <span className="text-sm">Trial - expira em {mockData.user.trialEndsAt}</span>
                </div>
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
            {mockData.licenses.slice(0, 3).map((license) => (
              <div key={license.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {license.key}
                  </p>
                  <p className="text-xs text-gray-500">
                    {license.activations}/{license.maxActivations} ativações
                  </p>
                </div>
                <span className="badge-success">Ativa</span>
              </div>
            ))}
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
            {mockData.tickets.length > 0 ? (
              mockData.tickets.slice(0, 3).map((ticket) => (
                <div key={ticket.id} className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {ticket.subject}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(ticket.createdAt).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <span className="badge-warning">Aberto</span>
                </div>
              ))
            ) : (
              <div className="text-center py-4">
                <TicketIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">Nenhum chamado</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Você não possui chamados abertos.
                </p>
                <div className="mt-6">
                  <Link href="/dashboard/tickets" className="btn-primary btn-sm">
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