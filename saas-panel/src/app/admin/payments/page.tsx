'use client'

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { 
  CreditCard,
  DollarSign,
  TrendingUp,
  Calendar,
  Download,
  Filter,
  Search,
  Eye,
  Check,
  X,
  AlertTriangle,
  RefreshCw
} from 'lucide-react'

interface Payment {
  id: string
  userId: string
  amount: number
  currency: string
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED'
  method: 'CREDIT_CARD' | 'PIX' | 'BOLETO' | 'PAYPAL'
  transactionId: string
  createdAt: string
  updatedAt: string
  user: {
    id: string
    email: string
    name: string | null
  }
  invoice?: {
    id: string
    number: string
  }
}

interface PaymentStats {
  totalRevenue: number
  monthlyRevenue: number
  totalTransactions: number
  successRate: number
  pendingPayments: number
  failedPayments: number
  refundedAmount: number
}

const fetchPayments = async (search?: string, status?: string, method?: string): Promise<Payment[]> => {
  const params = new URLSearchParams()
  if (search) params.append('search', search)
  if (status && status !== 'all') params.append('status', status)
  if (method && method !== 'all') params.append('method', method)
  
  const response = await fetch(`/api/admin/payments?${params.toString()}`)
  if (!response.ok) {
    throw new Error('Failed to fetch payments')
  }
  return response.json()
}

const fetchPaymentStats = async (): Promise<PaymentStats> => {
  const response = await fetch('/api/admin/payments/stats')
  if (!response.ok) {
    throw new Error('Failed to fetch payment stats')
  }
  return response.json()
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'COMPLETED':
      return 'bg-success-100 text-success-800'
    case 'PENDING':
      return 'bg-warning-100 text-warning-800'
    case 'FAILED':
      return 'bg-danger-100 text-danger-800'
    case 'REFUNDED':
      return 'bg-gray-100 text-gray-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

const getMethodColor = (method: string) => {
  switch (method) {
    case 'CREDIT_CARD':
      return 'bg-primary-100 text-primary-800'
    case 'PIX':
      return 'bg-success-100 text-success-800'
    case 'BOLETO':
      return 'bg-warning-100 text-warning-800'
    case 'PAYPAL':
      return 'bg-indigo-100 text-indigo-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'COMPLETED':
      return Check
    case 'PENDING':
      return RefreshCw
    case 'FAILED':
      return X
    case 'REFUNDED':
      return AlertTriangle
    default:
      return RefreshCw
  }
}

const formatCurrency = (amount: number, currency: string = 'BRL') => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: currency
  }).format(amount)
}

const getTimeAgo = (dateString: string) => {
  const date = new Date(dateString)
  const now = new Date()
  const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))
  
  if (diffInHours < 1) return 'Há menos de 1h'
  if (diffInHours < 24) return `Há ${diffInHours}h`
  
  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 7) return `Há ${diffInDays} dia(s)`
  
  return date.toLocaleDateString('pt-BR')
}

export default function AdminPaymentsPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [methodFilter, setMethodFilter] = useState('all')
  const [selectedPeriod, setSelectedPeriod] = useState('30d')

  const { data: payments = [], isLoading, error } = useQuery({
    queryKey: ['admin-payments', search, statusFilter, methodFilter],
    queryFn: () => fetchPayments(search, statusFilter, methodFilter),
    refetchInterval: 30000
  })

  const { data: stats } = useQuery({
    queryKey: ['admin-payment-stats', selectedPeriod],
    queryFn: fetchPaymentStats,
    refetchInterval: 60000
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
        <div className="text-danger-600 mb-4">Erro ao carregar pagamentos</div>
        <button 
          onClick={() => window.location.reload()} 
          className="btn-primary"
        >
          Tentar novamente
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Gerenciar Pagamentos
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {payments.length} pagamentos encontrados
          </p>
        </div>
        <div className="flex space-x-3">
          <button className="btn-secondary btn-sm flex items-center">
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </button>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500 text-sm"
          >
            <option value="7d">Últimos 7 dias</option>
            <option value="30d">Últimos 30 dias</option>
            <option value="90d">Últimos 90 dias</option>
            <option value="1y">Último ano</option>
          </select>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-success-100 rounded-md flex items-center justify-center">
                  <DollarSign className="h-4 w-4 text-success-600" />
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Receita Total</p>
                <p className="text-lg font-semibold text-gray-900">
                  {formatCurrency(stats.totalRevenue)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-primary-100 rounded-md flex items-center justify-center">
                  <TrendingUp className="h-4 w-4 text-primary-600" />
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Receita Mensal</p>
                <p className="text-lg font-semibold text-gray-900">
                  {formatCurrency(stats.monthlyRevenue)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-warning-100 rounded-md flex items-center justify-center">
                  <RefreshCw className="h-4 w-4 text-warning-600" />
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Pendentes</p>
                <p className="text-lg font-semibold text-gray-900">
                  {stats.pendingPayments}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-success-100 rounded-md flex items-center justify-center">
                  <Check className="h-4 w-4 text-success-600" />
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Taxa de Sucesso</p>
                <p className="text-lg font-semibold text-gray-900">
                  {stats.successRate.toFixed(1)}%
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters and search */}
      <div className="card">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por usuário, ID ou transação..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          {/* Filters */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="all">Todos os status</option>
                <option value="COMPLETED">Concluídos</option>
                <option value="PENDING">Pendentes</option>
                <option value="FAILED">Falharam</option>
                <option value="REFUNDED">Reembolsados</option>
              </select>
            </div>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="all">Todos os métodos</option>
              <option value="CREDIT_CARD">Cartão de Crédito</option>
              <option value="PIX">PIX</option>
              <option value="BOLETO">Boleto</option>
              <option value="PAYPAL">PayPal</option>
            </select>
          </div>
        </div>
      </div>

      {/* Payments table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Transação
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Usuário
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Valor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Método
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Data
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {payments.map((payment) => {
                const StatusIcon = getStatusIcon(payment.status)
                
                return (
                  <tr key={payment.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          #{payment.transactionId}
                        </div>
                        {payment.invoice && (
                          <div className="text-sm text-gray-500">
                            Fatura: {payment.invoice.number}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {payment.user.name || 'Sem nome'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {payment.user.email}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div className="font-semibold">
                        {formatCurrency(payment.amount, payment.currency)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getMethodColor(payment.method)}`}>
                        {payment.method === 'CREDIT_CARD' ? 'Cartão' :
                         payment.method === 'PIX' ? 'PIX' :
                         payment.method === 'BOLETO' ? 'Boleto' : 'PayPal'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <StatusIcon className={`h-4 w-4 mr-2 ${
                          payment.status === 'COMPLETED' ? 'text-success-600' :
                          payment.status === 'PENDING' ? 'text-warning-600' :
                          payment.status === 'FAILED' ? 'text-danger-600' : 'text-gray-600'
                        }`} />
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(payment.status)}`}>
                          {payment.status === 'COMPLETED' ? 'Concluído' :
                           payment.status === 'PENDING' ? 'Pendente' :
                           payment.status === 'FAILED' ? 'Falhou' : 'Reembolsado'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <div className="flex items-center">
                        <Calendar className="h-3 w-3 mr-1" />
                        {getTimeAgo(payment.createdAt)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      <button className="text-primary-600 hover:text-primary-700 p-1">
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                )
              })}
              
              {payments.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-sm font-medium text-gray-900 mb-2">Nenhum pagamento encontrado</h3>
                    <p className="text-sm text-gray-500">
                      Tente ajustar os filtros para encontrar pagamentos.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}