'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { 
  CheckIcon, 
  CreditCardIcon,
  ArrowLeftIcon,
  LoaderIcon,
  StarIcon,
  ShieldCheckIcon,
  CloudIcon,
  HeadphonesIcon,
  PaletteIcon,
  UsersIcon,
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
import Link from 'next/link'
import toast from 'react-hot-toast'

// Plan definitions
const plans = [
  {
    id: 'basic',
    name: 'Básico',
    price: 49.90,
    period: 'mês',
    description: 'Ideal para escolas pequenas com necessidades básicas',
    maxDevices: 1,
    features: [
      'Controle de sinais automáticos',
      'Reprodução de música e hinos',
      'Agendamento semanal',
      'Backup local',
      'Suporte via email',
      '1 dispositivo/computador'
    ],
    notIncluded: [
      'Backup na nuvem',
      'Suporte prioritário',
      'Personalização visual',
      'Múltiplos dispositivos'
    ],
    popular: false,
    color: 'gray'
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 99.90,
    period: 'mês',
    description: 'Para escolas médias que precisam de mais recursos',
    maxDevices: 3,
    features: [
      'Tudo do plano Básico',
      'Backup automático na nuvem',
      'Histórico completo de execuções',
      'Agendamentos condicionais',
      'Suporte prioritário',
      'Até 3 dispositivos/computadores',
      'Relatórios detalhados'
    ],
    notIncluded: [
      'Personalização visual',
      'Suporte 24/7'
    ],
    popular: true,
    color: 'blue'
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 199.90,
    period: 'mês',
    description: 'Solução completa para escolas grandes e redes',
    maxDevices: 10,
    features: [
      'Tudo do plano Premium',
      'Personalização visual completa',
      'Múltiplas zonas de áudio',
      'Integração com sistemas externos',
      'Suporte 24/7 por telefone',
      'Até 10 dispositivos/computadores',
      'Treinamento da equipe',
      'Gerenciamento centralizado'
    ],
    notIncluded: [],
    popular: false,
    color: 'purple'
  }
]

async function fetchBillingData() {
  const response = await fetch('/api/billing')
  if (!response.ok) throw new Error('Failed to fetch billing data')
  return response.json()
}

async function createCheckout(planId: string, returnUrl?: string) {
  const response = await fetch('/api/billing/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planId, returnUrl })
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to create checkout')
  }
  return response.json()
}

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
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()
  
  const [isUpdatingPayment, setIsUpdatingPayment] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null)
  const [showCheckout, setShowCheckout] = useState(false)
  const [showPlans, setShowPlans] = useState(false)
  
  // Get return URL for post-purchase redirect (e.g., license activation)
  const returnUrl = searchParams.get('returnUrl')
  const deviceId = searchParams.get('deviceId')

  const { data: billingData, isLoading } = useQuery({
    queryKey: ['billing'],
    queryFn: fetchBillingData
  })

  const checkoutMutation = useMutation({
    mutationFn: (planId: string) => createCheckout(planId, returnUrl || undefined),
    onSuccess: (data) => {
      if (data.checkoutUrl) {
        // Redirect to checkout URL (Stripe, etc.)
        window.location.href = data.checkoutUrl
      } else {
        // For development mode, show success and redirect
        toast.success('Compra realizada com sucesso!')
        queryClient.invalidateQueries({ queryKey: ['billing'] })
        queryClient.invalidateQueries({ queryKey: ['licenses'] })
        
        // Redirect based on context
        if (returnUrl) {
          router.push(returnUrl)
        } else if (deviceId) {
          router.push(`/dashboard/licenses/activate?deviceId=${deviceId}`)
        } else {
          router.push('/dashboard/licenses')
        }
      }
    },
    onError: (error: any) => {
      toast.error(error.message)
    }
  })

  const handlePlanSelect = (planId: string) => {
    setSelectedPlan(planId)
    setShowCheckout(true)
  }

  const handleCheckout = () => {
    if (!selectedPlan) return
    checkoutMutation.mutate(selectedPlan)
  }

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
        <div className="flex items-center justify-center py-12">
          <LoaderIcon className="h-8 w-8 animate-spin text-gray-400" />
          <span className="ml-2 text-gray-600">Carregando...</span>
        </div>
      </div>
    )
  }

  // Show checkout form if plan is selected
  if (showCheckout && selectedPlan) {
    const plan = plans.find(p => p.id === selectedPlan)!
    
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => setShowCheckout(false)}
            className="flex items-center text-gray-500 hover:text-gray-700"
          >
            <ArrowLeftIcon className="h-5 w-5 mr-1" />
            Voltar
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Finalizar Compra</h1>
            <p className="text-sm text-gray-500">
              Confirme os detalhes da sua assinatura
            </p>
          </div>
        </div>

        {/* Checkout form */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Order summary */}
          <div className="lg:col-span-1">
            <div className="card">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Resumo do Pedido</h3>
              
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <div className={`w-12 h-12 rounded-lg bg-${plan.color}-100 flex items-center justify-center`}>
                    <StarIcon className={`h-6 w-6 text-${plan.color}-600`} />
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">{plan.name}</h4>
                    <p className="text-sm text-gray-500">{plan.description}</p>
                  </div>
                </div>
                
                <div className="border-t pt-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Plano {plan.name}</span>
                    <span className="font-medium">R$ {plan.price.toFixed(2)}/{plan.period}</span>
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-sm text-gray-500">Dispositivos inclusos</span>
                    <span className="text-sm text-gray-500">{plan.maxDevices}</span>
                  </div>
                </div>
                
                <div className="border-t pt-4">
                  <div className="flex justify-between text-lg font-semibold">
                    <span>Total</span>
                    <span>R$ {plan.price.toFixed(2)}/{plan.period}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Renovação automática. Cancele a qualquer momento.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Checkout form */}
          <div className="lg:col-span-2">
            <div className="card">
              <h3 className="text-lg font-medium text-gray-900 mb-6">Informações de Pagamento</h3>
              
              {/* Development mode notice */}
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <div className="flex items-start space-x-3">
                  <ShieldCheckIcon className="h-5 w-5 text-yellow-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-yellow-900">Modo de Desenvolvimento</h4>
                    <p className="text-sm text-yellow-700 mt-1">
                      Este é um checkout simulado para testes. Nenhum pagamento real será processado.
                      Em produção, aqui seria integrado com Stripe, PagSeguro ou outro gateway de pagamento.
                    </p>
                  </div>
                </div>
              </div>

              {/* Fake form */}
              <form className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Nome no Cartão</label>
                    <input 
                      type="text" 
                      className="input" 
                      placeholder="João Silva"
                      defaultValue="João Silva"
                      disabled
                    />
                  </div>
                  <div>
                    <label className="label">CPF</label>
                    <input 
                      type="text" 
                      className="input" 
                      placeholder="000.000.000-00"
                      defaultValue="123.456.789-00"
                      disabled
                    />
                  </div>
                </div>
                
                <div>
                  <label className="label">Número do Cartão</label>
                  <input 
                    type="text" 
                    className="input" 
                    placeholder="0000 0000 0000 0000"
                    defaultValue="4111 1111 1111 1111"
                    disabled
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Validade</label>
                    <input 
                      type="text" 
                      className="input" 
                      placeholder="MM/AA"
                      defaultValue="12/25"
                      disabled
                    />
                  </div>
                  <div>
                    <label className="label">CVV</label>
                    <input 
                      type="text" 
                      className="input" 
                      placeholder="123"
                      defaultValue="123"
                      disabled
                    />
                  </div>
                </div>
              </form>

              {/* Checkout button */}
              <div className="mt-6 pt-6 border-t">
                <button
                  onClick={handleCheckout}
                  disabled={checkoutMutation.isPending}
                  className="btn-primary w-full text-lg py-3"
                >
                  {checkoutMutation.isPending ? (
                    <>
                      <LoaderIcon className="h-5 w-5 mr-2 animate-spin" />
                      Processando...
                    </>
                  ) : (
                    <>
                      <CreditCardIcon className="h-5 w-5 mr-2" />
                      Confirmar Compra - R$ {plan.price.toFixed(2)}/{plan.period}
                    </>
                  )}
                </button>
                
                <p className="text-xs text-gray-500 text-center mt-2">
                  Ao confirmar, você concorda com nossos Termos de Uso e Política de Privacidade.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Show plans if no subscription, coming from redirect, or user wants to change plans
  const shouldShowPlans = !billingData?.subscription || showPlans || returnUrl || deviceId
  
  if (shouldShowPlans) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Planos e Preços</h1>
            <p className="text-sm text-gray-500">
              Escolha o plano ideal para sua escola
            </p>
          </div>
          
          {billingData?.subscription && !returnUrl && !deviceId && (
            <button
              onClick={() => setShowPlans(false)}
              className="flex items-center text-gray-500 hover:text-gray-700"
            >
              <ArrowLeftIcon className="h-5 w-5 mr-1" />
              Voltar ao Faturamento
            </button>
          )}
        </div>

        {/* Coming from license activation */}
        {(returnUrl || deviceId) && (
          <div className="card bg-blue-50 border-blue-200">
            <div className="flex items-start space-x-3">
              <ShieldCheckIcon className="h-6 w-6 text-blue-600 mt-1" />
              <div className="flex-1">
                <h3 className="text-lg font-medium text-blue-900">
                  Licença Necessária
                </h3>
                <p className="text-blue-700 mt-1">
                  {deviceId 
                    ? `Para ativar o dispositivo ${deviceId}, você precisa adquirir uma licença primeiro.`
                    : 'Para continuar com a ativação, você precisa adquirir uma licença primeiro.'
                  }
                </p>
                <p className="text-sm text-blue-600 mt-2">
                  Após a compra, você será redirecionado automaticamente para ativar sua licença.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Plans grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative card hover:shadow-lg transition-shadow ${
                plan.popular ? 'ring-2 ring-blue-500' : ''
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-blue-500 text-white text-xs font-medium px-3 py-1 rounded-full">
                    Mais Popular
                  </span>
                </div>
              )}
              
              <div className="text-center mb-6">
                <div className={`mx-auto w-12 h-12 rounded-lg bg-${plan.color}-100 flex items-center justify-center mb-3`}>
                  <StarIcon className={`h-6 w-6 text-${plan.color}-600`} />
                </div>
                <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                <p className="text-gray-500 text-sm mt-1">{plan.description}</p>
                <div className="mt-4">
                  <span className="text-3xl font-bold text-gray-900">
                    R$ {plan.price.toFixed(2)}
                  </span>
                  <span className="text-gray-500">/{plan.period}</span>
                </div>
              </div>

              {/* Features */}
              <div className="space-y-3 mb-6">
                {plan.features.map((feature, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <CheckIcon className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-gray-700">{feature}</span>
                  </div>
                ))}
                
                {plan.notIncluded.map((feature, index) => (
                  <div key={index} className="flex items-start space-x-3 opacity-50">
                    <div className="h-5 w-5 mt-0.5 flex-shrink-0 flex items-center justify-center">
                      <div className="h-3 w-3 rounded-full border-2 border-gray-300"></div>
                    </div>
                    <span className="text-sm text-gray-500 line-through">{feature}</span>
                  </div>
                ))}
              </div>

              {/* CTA Button */}
              <button
                onClick={() => handlePlanSelect(plan.id)}
                className={`w-full py-3 px-4 rounded-lg font-medium transition-colors ${
                  plan.popular
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                }`}
              >
                {billingData?.subscription?.plan === plan.name 
                  ? 'Plano Atual' 
                  : 'Escolher Plano'
                }
              </button>
            </div>
          ))}
        </div>

        {/* Features comparison */}
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-6">Comparação Detalhada</h3>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 font-medium text-gray-900">Recursos</th>
                  <th className="text-center py-3 font-medium text-gray-900">Básico</th>
                  <th className="text-center py-3 font-medium text-gray-900">Premium</th>
                  <th className="text-center py-3 font-medium text-gray-900">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                <tr>
                  <td className="py-3 text-gray-700">Dispositivos inclusos</td>
                  <td className="text-center py-3">1</td>
                  <td className="text-center py-3">3</td>
                  <td className="text-center py-3">10</td>
                </tr>
                <tr>
                  <td className="py-3 text-gray-700 flex items-center">
                    <CloudIcon className="h-4 w-4 mr-2" />
                    Backup na nuvem
                  </td>
                  <td className="text-center py-3">❌</td>
                  <td className="text-center py-3">✅</td>
                  <td className="text-center py-3">✅</td>
                </tr>
                <tr>
                  <td className="py-3 text-gray-700 flex items-center">
                    <HeadphonesIcon className="h-4 w-4 mr-2" />
                    Suporte prioritário
                  </td>
                  <td className="text-center py-3">❌</td>
                  <td className="text-center py-3">✅</td>
                  <td className="text-center py-3">✅</td>
                </tr>
                <tr>
                  <td className="py-3 text-gray-700 flex items-center">
                    <PaletteIcon className="h-4 w-4 mr-2" />
                    Personalização visual
                  </td>
                  <td className="text-center py-3">❌</td>
                  <td className="text-center py-3">❌</td>
                  <td className="text-center py-3">✅</td>
                </tr>
                <tr>
                  <td className="py-3 text-gray-700 flex items-center">
                    <UsersIcon className="h-4 w-4 mr-2" />
                    Treinamento da equipe
                  </td>
                  <td className="text-center py-3">❌</td>
                  <td className="text-center py-3">❌</td>
                  <td className="text-center py-3">✅</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ */}
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Perguntas Frequentes</h3>
          
          <div className="space-y-4">
            <div>
              <h4 className="font-medium text-gray-900">Posso mudar de plano a qualquer momento?</h4>
              <p className="text-sm text-gray-600 mt-1">
                Sim! Você pode fazer upgrade ou downgrade do seu plano a qualquer momento. 
                As mudanças são aplicadas imediatamente e o valor é ajustado proporcionalmente.
              </p>
            </div>
            
            <div>
              <h4 className="font-medium text-gray-900">Como funciona o período de teste?</h4>
              <p className="text-sm text-gray-600 mt-1">
                Oferecemos 7 dias de teste gratuito em todos os planos. 
                Você pode cancelar a qualquer momento durante o período de teste sem cobrança.
              </p>
            </div>
            
            <div>
              <h4 className="font-medium text-gray-900">O que acontece se eu cancelar?</h4>
              <p className="text-sm text-gray-600 mt-1">
                Seu acesso continua até o final do período pago. Após isso, 
                seus dados ficam seguros por 30 dias para caso você queira reativar.
              </p>
            </div>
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
            <button 
              onClick={() => setShowPlans(true)}
              className="btn-primary"
            >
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