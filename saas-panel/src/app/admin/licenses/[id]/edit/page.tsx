'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useQuery, useMutation } from '@tanstack/react-query'
import { ArrowLeft, Key, User, Calendar, Smartphone, Building, Activity } from 'lucide-react'
import Link from 'next/link'

interface License {
  id: string
  type: 'BASIC' | 'PREMIUM' | 'ENTERPRISE'
  status: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'CANCELLED'
  validUntil: string
  maxDevices: number
  features: object
  createdAt: string
  updatedAt: string
  user: {
    id: string
    email: string
    name: string | null
  }
  school: {
    id: string
    name: string
  } | null
  activations: Array<{
    id: string
    deviceId: string
    deviceName: string | null
    activatedAt: string
    lastSeen: string
  }>
  _count: {
    activations: number
  }
}

interface UpdateLicenseData {
  type: 'BASIC' | 'PREMIUM' | 'ENTERPRISE'
  status: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'CANCELLED'
  validUntil: string
  maxDevices: number
}

const fetchLicense = async (id: string): Promise<License> => {
  const response = await fetch(`/api/admin/licenses/${id}`)
  if (!response.ok) {
    throw new Error('Failed to fetch license')
  }
  return response.json()
}

const updateLicense = async (id: string, data: UpdateLicenseData) => {
  const response = await fetch(`/api/admin/licenses/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to update license')
  }

  return response.json()
}

const getLicenseFeatures = (type: string) => {
  switch (type) {
    case 'BASIC':
      return {
        name: 'Básica',
        price: 'R$ 29,90/mês',
        features: [
          'Controle básico de sinais',
          'Até 1 dispositivo',
          'Suporte por email',
          'Backup manual'
        ]
      }
    case 'PREMIUM':
      return {
        name: 'Premium',
        price: 'R$ 79,90/mês',
        features: [
          'Controle avançado de sinais',
          'Até 5 dispositivos',
          'Suporte prioritário',
          'Backup automático',
          'Agendamentos condicionais'
        ]
      }
    case 'ENTERPRISE':
      return {
        name: 'Enterprise',
        price: 'R$ 199,90/mês',
        features: [
          'Todas as funcionalidades',
          'Dispositivos ilimitados',
          'Suporte 24/7',
          'Backup em tempo real',
          'Relatórios avançados',
          'API personalizada'
        ]
      }
    default:
      return null
  }
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'ACTIVE':
      return 'text-green-600 bg-green-100'
    case 'EXPIRED':
      return 'text-red-600 bg-red-100'
    case 'SUSPENDED':
      return 'text-yellow-600 bg-yellow-100'
    case 'CANCELLED':
      return 'text-gray-600 bg-gray-100'
    default:
      return 'text-gray-600 bg-gray-100'
  }
}

export default function EditLicensePage() {
  const router = useRouter()
  const params = useParams()
  const licenseId = params.id as string

  const [formData, setFormData] = useState<UpdateLicenseData>({
    type: 'BASIC',
    status: 'ACTIVE',
    validUntil: '',
    maxDevices: 1
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const { data: license, isLoading, error } = useQuery({
    queryKey: ['admin-license', licenseId],
    queryFn: () => fetchLicense(licenseId),
    enabled: !!licenseId
  })

  const updateMutation = useMutation({
    mutationFn: (data: UpdateLicenseData) => updateLicense(licenseId, data),
    onSuccess: () => {
      router.push('/admin/licenses')
    },
    onError: (error: Error) => {
      setErrors({ submit: error.message })
    }
  })

  // Initialize form with license data
  useEffect(() => {
    if (license) {
      setFormData({
        type: license.type,
        status: license.status,
        validUntil: license.validUntil.split('T')[0], // Convert to date format
        maxDevices: license.maxDevices
      })
    }
  }, [license])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    // Validation
    const newErrors: Record<string, string> = {}

    if (!formData.validUntil) newErrors.validUntil = 'Data de expiração é obrigatória'
    if (formData.maxDevices < 1) newErrors.maxDevices = 'Número de dispositivos deve ser pelo menos 1'
    if (formData.maxDevices > 100) newErrors.maxDevices = 'Número de dispositivos não pode exceder 100'

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    updateMutation.mutate(formData)
  }

  const handleInputChange = (field: keyof UpdateLicenseData, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (error || !license) {
    return (
      <div className="text-center py-12">
        <div className="text-danger-600 mb-4">Erro ao carregar licença</div>
        <Link href="/admin/licenses" className="btn-primary">
          Voltar para licenças
        </Link>
      </div>
    )
  }

  const currentLicenseInfo = getLicenseFeatures(formData.type)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/admin/licenses"
          className="p-2 hover:bg-gray-100 rounded-md transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Editar Licença
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Licença de {license.user.name || license.user.email}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="card space-y-6">
            <h2 className="text-lg font-medium text-gray-900 border-b border-gray-200 pb-3">
              Configurações da Licença
            </h2>

            {/* Error message */}
            {errors.submit && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-600">{errors.submit}</p>
              </div>
            )}

            {/* User Info (readonly) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <User className="inline h-4 w-4 mr-2" />
                Usuário
              </label>
              <div className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">
                <div className="flex items-center">
                  <div className="flex-shrink-0 h-8 w-8">
                    <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center">
                      <User className="h-4 w-4 text-primary-600" />
                    </div>
                  </div>
                  <div className="ml-3">
                    <div className="text-sm font-medium text-gray-900">
                      {license.user.name || 'Sem nome'}
                    </div>
                    <div className="text-sm text-gray-500">
                      {license.user.email}
                    </div>
                  </div>
                </div>
              </div>
              <p className="mt-1 text-sm text-gray-500">
                O usuário não pode ser alterado após a criação
              </p>
            </div>

            {/* License Type */}
            <div>
              <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-2">
                <Key className="inline h-4 w-4 mr-2" />
                Tipo de Licença *
              </label>
              <div className="grid grid-cols-1 gap-3">
                {['BASIC', 'PREMIUM', 'ENTERPRISE'].map((type) => {
                  const info = getLicenseFeatures(type)
                  if (!info) return null
                  
                  return (
                    <label
                      key={type}
                      className={`relative flex cursor-pointer rounded-lg border p-4 focus:outline-none ${
                        formData.type === type
                          ? 'border-primary-600 ring-2 ring-primary-600 bg-primary-50'
                          : 'border-gray-300 bg-white hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="type"
                        value={type}
                        checked={formData.type === type}
                        onChange={(e) => handleInputChange('type', e.target.value as 'BASIC' | 'PREMIUM' | 'ENTERPRISE')}
                        className="sr-only"
                        disabled={updateMutation.isPending}
                      />
                      <div className="flex w-full items-center justify-between">
                        <div className="flex flex-col">
                          <span className="block text-sm font-medium text-gray-900">
                            {info.name}
                          </span>
                          <span className="block text-sm text-gray-500">
                            {info.price}
                          </span>
                        </div>
                        <div className={`flex-shrink-0 text-primary-600 ${
                          formData.type === type ? 'block' : 'hidden'
                        }`}>
                          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </div>
                      </div>
                    </label>
                  )
                })}
              </div>
            </div>

            {/* Status */}
            <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-2">
                <Activity className="inline h-4 w-4 mr-2" />
                Status *
              </label>
              <select
                id="status"
                value={formData.status}
                onChange={(e) => handleInputChange('status', e.target.value as 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'CANCELLED')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                disabled={updateMutation.isPending}
              >
                <option value="ACTIVE">Ativa</option>
                <option value="SUSPENDED">Suspensa</option>
                <option value="EXPIRED">Expirada</option>
                <option value="CANCELLED">Cancelada</option>
              </select>
              <p className="mt-1 text-sm text-gray-500">
                {formData.status === 'ACTIVE' && 'Licença ativa e funcional'}
                {formData.status === 'SUSPENDED' && 'Licença temporariamente desabilitada'}
                {formData.status === 'EXPIRED' && 'Licença expirou e não está mais válida'}
                {formData.status === 'CANCELLED' && 'Licença cancelada permanentemente'}
              </p>
            </div>

            {/* Max Devices */}
            <div>
              <label htmlFor="maxDevices" className="block text-sm font-medium text-gray-700 mb-2">
                <Smartphone className="inline h-4 w-4 mr-2" />
                Número Máximo de Dispositivos *
              </label>
              <input
                type="number"
                id="maxDevices"
                min="1"
                max="100"
                value={formData.maxDevices}
                onChange={(e) => handleInputChange('maxDevices', parseInt(e.target.value) || 1)}
                className={`w-full px-3 py-2 border rounded-md focus:ring-primary-500 focus:border-primary-500 ${
                  errors.maxDevices ? 'border-red-500' : 'border-gray-300'
                }`}
                disabled={updateMutation.isPending}
              />
              {errors.maxDevices && <p className="mt-1 text-sm text-red-600">{errors.maxDevices}</p>}
              <p className="mt-1 text-sm text-gray-500">
                Dispositivos ativos: {license._count.activations} de {license.maxDevices}
              </p>
            </div>

            {/* Valid Until */}
            <div>
              <label htmlFor="validUntil" className="block text-sm font-medium text-gray-700 mb-2">
                <Calendar className="inline h-4 w-4 mr-2" />
                Data de Expiração *
              </label>
              <input
                type="date"
                id="validUntil"
                value={formData.validUntil}
                onChange={(e) => handleInputChange('validUntil', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:ring-primary-500 focus:border-primary-500 ${
                  errors.validUntil ? 'border-red-500' : 'border-gray-300'
                }`}
                disabled={updateMutation.isPending}
              />
              {errors.validUntil && <p className="mt-1 text-sm text-red-600">{errors.validUntil}</p>}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-6 border-t border-gray-200">
              <Link
                href="/admin/licenses"
                className="btn-secondary"
              >
                Cancelar
              </Link>
              <button
                type="submit"
                disabled={updateMutation.isPending}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {updateMutation.isPending ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          </form>
        </div>

        {/* License Info Sidebar */}
        <div className="space-y-6">
          {/* Current Status */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Status Atual
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Status</span>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(license.status)}`}>
                  {license.status === 'ACTIVE' ? 'Ativa' :
                   license.status === 'EXPIRED' ? 'Expirada' :
                   license.status === 'SUSPENDED' ? 'Suspensa' : 'Cancelada'}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Expira em</span>
                <span className="text-sm font-medium text-gray-900">
                  {new Date(license.validUntil).toLocaleDateString('pt-BR')}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Dispositivos</span>
                <span className="text-sm font-medium text-gray-900">
                  {license._count.activations}/{license.maxDevices}
                </span>
              </div>
            </div>
          </div>

          {/* License Features */}
          {currentLicenseInfo && (
            <div className="card">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Licença {currentLicenseInfo.name}
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Preço</span>
                  <span className="text-sm font-medium text-gray-900">
                    {currentLicenseInfo.price}
                  </span>
                </div>
                
                <div>
                  <span className="text-sm font-medium text-gray-700 block mb-2">
                    Funcionalidades:
                  </span>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {currentLicenseInfo.features.map((feature, index) => (
                      <li key={index} className="flex items-center">
                        <svg className="h-4 w-4 text-green-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Active Devices */}
          {license.activations && license.activations.length > 0 && (
            <div className="card">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Dispositivos Ativos
              </h3>
              <div className="space-y-3">
                {license.activations.slice(0, 5).map((activation) => (
                  <div key={activation.id} className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {activation.deviceName || 'Dispositivo sem nome'}
                      </div>
                      <div className="text-xs text-gray-500">
                        Último acesso: {getTimeAgo(activation.lastSeen)}
                      </div>
                    </div>
                  </div>
                ))}
                {license.activations.length > 5 && (
                  <p className="text-sm text-gray-500 text-center pt-2 border-t">
                    +{license.activations.length - 5} dispositivos adicionais
                  </p>
                )}
              </div>
            </div>
          )}

          {/* License Details */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Detalhes da Licença
            </h3>
            <div className="space-y-3">
              <div>
                <dt className="text-sm font-medium text-gray-500">Criada em</dt>
                <dd className="text-sm text-gray-900 mt-1">
                  {new Date(license.createdAt).toLocaleDateString('pt-BR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </dd>
              </div>
              
              <div>
                <dt className="text-sm font-medium text-gray-500">Última atualização</dt>
                <dd className="text-sm text-gray-900 mt-1">
                  {new Date(license.updatedAt).toLocaleDateString('pt-BR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </dd>
              </div>
              
              <div>
                <dt className="text-sm font-medium text-gray-500">ID da Licença</dt>
                <dd className="text-sm text-gray-900 font-mono break-all mt-1">
                  {license.id}
                </dd>
              </div>

              {license.school && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">Escola</dt>
                  <dd className="text-sm text-gray-900 flex items-center mt-1">
                    <Building className="h-3 w-3 mr-1" />
                    {license.school.name}
                  </dd>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}