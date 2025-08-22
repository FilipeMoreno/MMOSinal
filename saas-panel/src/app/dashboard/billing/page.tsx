'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { 
  CreditCardIcon,
  DownloadIcon,
  CalendarIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  AlertTriangleIcon,
  RefreshCwIcon,
  PlusIcon,
  ExternalLinkIcon
} from 'lucide-react'
import { formatDistance } from 'date-fns'
import { ptBR } from 'date-fns/locale'

// Mock data for billing information
const mockBillingData = {
  subscription: {
    plan: 'Professional',
    status: 'active',
    currentPeriodStart: '2024-01-01T00:00:00Z',
    currentPeriodEnd: '2024-02-01T00:00:00Z',
    cancelAtPeriodEnd: false,
    price: 29.90,
    currency: 'BRL',
    interval: 'month',
    trialEnd: null,
    nextBillingDate: '2024-02-01T00:00:00Z'
  },
  paymentMethod: {
    type: 'card',
    brand: 'visa',
    last4: '4242',
    expMonth: 12,
    expYear: 2025,
    country: 'BR'
  },
  usage: {
    licenses: {
      used: 2,
      included: 5,
      additional: 0
    },
    storage: {
      used: 2.4, // GB
      included: 10, // GB
      additional: 0
    }
  },
  invoices: [
    {
      id: 'inv_001',
      number: 'MMO-2024-001',
      status: 'paid',
      amount: 29.90,
      currency: 'BRL',
      description: 'Assinatura MMOSinal Professional - Jan/2024',
      created: '2024-01-01T00:00:00Z',
      paidAt: '2024-01-01T00:05:00Z',
      dueDate: '2024-01-01T23:59:59Z',
      invoiceUrl: '#',
      paymentMethod: 'Cartão Visa ****4242'
    },
    {
      id: 'inv_002',
      number: 'MMO-2023-012',
      status: 'paid',
      amount: 29.90,
      currency: 'BRL',
      description: 'Assinatura MMOSinal Professional - Dez/2023',
      created: '2023-12-01T00:00:00Z',
      paidAt: '2023-12-01T00:03:00Z',
      dueDate: '2023-12-01T23:59:59Z',
      invoiceUrl: '#',
      paymentMethod: 'Cartão Visa ****4242'
    },
    {
      id: 'inv_003',
      number: 'MMO-2023-011',
      status: 'paid',
      amount: 29.90,
      currency: 'BRL',
      description: 'Assinatura MMOSinal Professional - Nov/2023',
      created: '2023-11-01T00:00:00Z',
      paidAt: '2023-11-01T00:02:00Z',
      dueDate: '2023-11-01T23:59:59Z',
      invoiceUrl: '#',
      paymentMethod: 'Cartão Visa ****4242'
    }
  ]
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'paid':
      return 'badge-success'
    case 'pending':
      return 'badge-warning'
    case 'failed':
      return 'badge-danger'
    case 'cancelled':
      return 'badge-gray'
    default:
      return 'badge-gray'
  }
}

const getStatusText = (status: string) => {
  switch (status) {
    case 'paid':
      return 'Pago'
    case 'pending':
      return 'Pendente'
    case 'failed':
      return 'Falhou'
    case 'cancelled':
      return 'Cancelado'
    default:
      return 'Desconhecido'
  }
}

const getSubscriptionStatusColor = (status: string) => {
  switch (status) {
    case 'active':
      return 'text-success-600 bg-success-100'
    case 'trialing':
      return 'text-primary-600 bg-primary-100'
    case 'past_due':
      return 'text-warning-600 bg-warning-100'
    case 'cancelled':
      return 'text-danger-600 bg-danger-100'
    default:
      return 'text-gray-600 bg-gray-100'
  }
}

const getSubscriptionStatusText = (status: string) => {
  switch (status) {
    case 'active':
      return 'Ativa'
    case 'trialing':
      return 'Trial'
    case 'past_due':
      return 'Atrasada'
    case 'cancelled':
      return 'Cancelada'
    default:
      return 'Desconhecida'
  }
}

export default function BillingPage() {
  const [isUpdatingPayment, setIsUpdatingPayment] = useState(false)

  const { data: billingData, isLoading } = useQuery({
    queryKey: ['billing'],
    queryFn: async () => {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      return mockBillingData
    }
  })

  const handleUpdatePaymentMethod = async () => {
    setIsUpdatingPayment(true)
    // Implementation for updating payment method (Stripe)
    await new Promise(resolve => setTimeout(resolve, 2000))
    setIsUpdatingPayment(false)
  }

  const handleCancelSubscription = async () => {
    // Implementation for canceling subscription
    console.log('Canceling subscription...')
  }

  const handleDownloadInvoice = (invoiceId: string) => {
    // Implementation for downloading invoice
    console.log('Downloading invoice:', invoiceId)
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-48 bg-gray-200 rounded"></div>
            <div className="h-48 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  const subscription = billingData?.subscription
  const paymentMethod = billingData?.paymentMethod
  const usage = billingData?.usage
  const invoices = billingData?.invoices

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Faturamento</h1>
        <p className="mt-1 text-sm text-gray-500">
          Gerencie sua assinatura, formas de pagamento e faturas
        </p>
      </div>

      {/* Subscription overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Current plan */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Plano Atual</h3>
            <span className={`badge ${getSubscriptionStatusColor(subscription?.status || '')}`}>
              {getSubscriptionStatusText(subscription?.status || '')}
            </span>
          </div>
          
          <div className="space-y-3">
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {subscription?.plan}
              </p>
              <p className="text-sm text-gray-500">
                R$ {subscription?.price?.toFixed(2)}/mês
              </p>
            </div>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Período atual:</span>
                <span className="text-gray-900">
                  {subscription?.currentPeriodStart && new Date(subscription.currentPeriodStart).toLocaleDateString('pt-BR')} - {subscription?.currentPeriodEnd && new Date(subscription.currentPeriodEnd).toLocaleDateString('pt-BR')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Próxima cobrança:</span>
                <span className="text-gray-900">
                  {subscription?.nextBillingDate && new Date(subscription.nextBillingDate).toLocaleDateString('pt-BR')}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex space-x-3">
            <button className="btn-primary">
              Alterar Plano
            </button>
            <button 
              onClick={handleCancelSubscription}
              className="btn-secondary"
            >
              Cancelar
            </button>
          </div>
        </div>

        {/* Payment method */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Forma de Pagamento</h3>
            <button
              onClick={handleUpdatePaymentMethod}
              disabled={isUpdatingPayment}
              className="btn-secondary btn-sm"
            >
              {isUpdatingPayment ? (
                <RefreshCwIcon className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <PlusIcon className="h-4 w-4 mr-1" />
              )}
              Atualizar
            </button>
          </div>
          
          {paymentMethod ? (
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 bg-gray-100 rounded-lg flex items-center justify-center">
                  <CreditCardIcon className="h-6 w-6 text-gray-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {paymentMethod.brand.toUpperCase()} •••• {paymentMethod.last4}
                  </p>
                  <p className="text-xs text-gray-500">
                    Expira em {paymentMethod.expMonth.toString().padStart(2, '0')}/{paymentMethod.expYear}
                  </p>
                </div>
              </div>
              
              {/* Check if card is expiring soon */}
              {paymentMethod.expYear === new Date().getFullYear() && 
               paymentMethod.expMonth <= new Date().getMonth() + 3 && (
                <div className="flex items-center p-3 bg-warning-50 rounded-md">
                  <AlertTriangleIcon className="h-5 w-5 text-warning-600 mr-2" />
                  <p className="text-sm text-warning-700">
                    Seu cartão expira em breve. Atualize para evitar interrupções.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-4">
              <CreditCardIcon className="mx-auto h-8 w-8 text-gray-400" />
              <p className="text-sm text-gray-500 mt-2">
                Nenhuma forma de pagamento configurada
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Usage overview */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Uso do Plano</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Licenses usage */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700">Licenças</span>
              <span className="text-sm text-gray-500">
                {usage?.licenses.used}/{usage?.licenses.included} usadas
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-primary-600 h-2 rounded-full"
                style={{ width: `${(usage?.licenses.used || 0) / (usage?.licenses.included || 1) * 100}%` }}
              ></div>
            </div>
            {usage?.licenses.additional && usage.licenses.additional > 0 && (
              <p className="text-xs text-gray-500 mt-1">
                + {usage.licenses.additional} licenças adicionais
              </p>
            )}
          </div>

          {/* Storage usage */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700">Armazenamento</span>
              <span className="text-sm text-gray-500">
                {usage?.storage.used} GB / {usage?.storage.included} GB
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-success-600 h-2 rounded-full"
                style={{ width: `${(usage?.storage.used || 0) / (usage?.storage.included || 1) * 100}%` }}
              ></div>
            </div>
            {usage?.storage.additional && usage.storage.additional > 0 && (
              <p className="text-xs text-gray-500 mt-1">
                + {usage.storage.additional} GB adicional
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Invoices */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Histórico de Faturas</h3>
          <span className="text-sm text-gray-500">
            {invoices?.length || 0} faturas
          </span>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Fatura
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Valor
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
              {invoices?.map((invoice) => (
                <tr key={invoice.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {invoice.number}
                      </div>
                      <div className="text-sm text-gray-500 truncate max-w-xs">
                        {invoice.description}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={getStatusColor(invoice.status)}>
                      {getStatusText(invoice.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    R$ {invoice.amount.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div>
                      <div>{new Date(invoice.created).toLocaleDateString('pt-BR')}</div>
                      {invoice.paidAt && (
                        <div className="text-xs text-success-600">
                          Pago em {new Date(invoice.paidAt).toLocaleDateString('pt-BR')}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => handleDownloadInvoice(invoice.id)}
                      className="text-primary-600 hover:text-primary-900 mr-3"
                    >
                      <DownloadIcon className="h-4 w-4" />
                    </button>
                    <button className="text-primary-600 hover:text-primary-900">
                      <ExternalLinkIcon className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {(!invoices || invoices.length === 0) && (
          <div className="text-center py-8">
            <CreditCardIcon className="mx-auto h-8 w-8 text-gray-400" />
            <p className="text-sm text-gray-500 mt-2">
              Nenhuma fatura encontrada
            </p>
          </div>
        )}
      </div>

      {/* Billing info */}
      <div className="card bg-blue-50 border-blue-200">
        <div className="flex items-start space-x-3">
          <CalendarIcon className="h-5 w-5 text-blue-600 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-blue-900">Informações de Faturamento</h4>
            <p className="text-sm text-blue-700 mt-1">
              As cobranças são processadas no dia {subscription?.nextBillingDate && new Date(subscription.nextBillingDate).getDate()} de cada mês. 
              Você receberá um email de confirmação após cada pagamento. Em caso de falha no pagamento, 
              tentaremos novamente por 3 dias antes de suspender o serviço.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}