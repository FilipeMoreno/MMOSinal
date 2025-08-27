'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowLeft, Key, User, Calendar, Smartphone, Building } from 'lucide-react'
import Link from 'next/link'

interface CreateLicenseData {
  userId: string
  type: 'BASIC' | 'PREMIUM' | 'ENTERPRISE'
  validUntil: string
  maxDevices: number
}

interface User {
  id: string
  email: string
  name: string | null
}

const createLicense = async (data: CreateLicenseData) => {
  const response = await fetch('/api/admin/licenses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to create license')
  }

  return response.json()
}

const fetchUsers = async (): Promise<User[]> => {
  const response = await fetch('/api/admin/users')
  if (!response.ok) {
    throw new Error('Failed to fetch users')
  }
  return response.json()
}

export default function CreateLicensePage() {
  const router = useRouter()
  const [formData, setFormData] = useState<CreateLicenseData>({
    userId: '',
    type: 'BASIC',
    validUntil: '',
    maxDevices: 1
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Fetch users for selection
  const { data: users = [] } = useQuery({
    queryKey: ['admin-users-for-license'],
    queryFn: fetchUsers
  })

  const createMutation = useMutation({
    mutationFn: createLicense,
    onSuccess: () => {
      router.push('/admin/licenses')
    },
    onError: (error: Error) => {
      setErrors({ submit: error.message })
    }
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    // Validation
    const newErrors: Record<string, string> = {}

    if (!formData.userId) newErrors.userId = 'Usuário é obrigatório'
    if (!formData.validUntil) newErrors.validUntil = 'Data de expiração é obrigatória'
    else {
      const validUntilDate = new Date(formData.validUntil)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      if (validUntilDate <= today) newErrors.validUntil = 'Data de expiração deve ser futura'
    }
    if (formData.maxDevices < 1) newErrors.maxDevices = 'Número de dispositivos deve ser pelo menos 1'
    if (formData.maxDevices > 100) newErrors.maxDevices = 'Número de dispositivos não pode exceder 100'

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    createMutation.mutate(formData)
  }

  const handleInputChange = (field: keyof CreateLicenseData, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  // Set default expiry date to 1 year from now
  const getDefaultExpiryDate = () => {
    const date = new Date()
    date.setFullYear(date.getFullYear() + 1)
    return date.toISOString().split('T')[0]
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
          ],
          devices: 1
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
          ],
          devices: 5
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
          ],
          devices: 50
        }
      default:
        return null
    }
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
            Criar Nova Licença
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Configure uma nova licença para um usuário
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="card space-y-6">
            <h2 className="text-lg font-medium text-gray-900 border-b border-gray-200 pb-3">
              Configuração da Licença
            </h2>

            {/* Error message */}
            {errors.submit && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-600">{errors.submit}</p>
              </div>
            )}

            {/* User Selection */}
            <div>
              <label htmlFor="userId" className="block text-sm font-medium text-gray-700 mb-2">
                <User className="inline h-4 w-4 mr-2" />
                Usuário *
              </label>
              <select
                id="userId"
                value={formData.userId}
                onChange={(e) => handleInputChange('userId', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:ring-primary-500 focus:border-primary-500 ${
                  errors.userId ? 'border-red-500' : 'border-gray-300'
                }`}
                disabled={createMutation.isPending}
              >
                <option value="">Selecione um usuário</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name || 'Sem nome'} ({user.email})
                  </option>
                ))}
              </select>
              {errors.userId && <p className="mt-1 text-sm text-red-600">{errors.userId}</p>}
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
                        onChange={(e) => {
                          handleInputChange('type', e.target.value as 'BASIC' | 'PREMIUM' | 'ENTERPRISE')
                          handleInputChange('maxDevices', info.devices)
                        }}
                        className="sr-only"
                        disabled={createMutation.isPending}
                      />
                      <div className="flex w-full items-center justify-between">
                        <div className="flex flex-col">
                          <span className="block text-sm font-medium text-gray-900">
                            {info.name}
                          </span>
                          <span className="block text-sm text-gray-500">
                            {info.price} • Até {info.devices === 50 ? 'ilimitados' : info.devices} dispositivo(s)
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
                disabled={createMutation.isPending}
              />
              {errors.maxDevices && <p className="mt-1 text-sm text-red-600">{errors.maxDevices}</p>}
              <p className="mt-1 text-sm text-gray-500">
                Número de dispositivos que podem usar esta licença simultaneamente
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
                value={formData.validUntil || getDefaultExpiryDate()}
                onChange={(e) => handleInputChange('validUntil', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:ring-primary-500 focus:border-primary-500 ${
                  errors.validUntil ? 'border-red-500' : 'border-gray-300'
                }`}
                disabled={createMutation.isPending}
              />
              {errors.validUntil && <p className="mt-1 text-sm text-red-600">{errors.validUntil}</p>}
              <p className="mt-1 text-sm text-gray-500">
                Data até a qual a licença será válida
              </p>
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
                disabled={createMutation.isPending}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {createMutation.isPending ? 'Criando...' : 'Criar Licença'}
              </button>
            </div>
          </form>
        </div>

        {/* License Info Sidebar */}
        <div className="space-y-6">
          {/* License Preview */}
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

          {/* Important Notes */}
          <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
            <h3 className="text-sm font-medium text-blue-800 mb-2">
              Informações Importantes
            </h3>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• A licença será ativada automaticamente após a criação</li>
              <li>• O usuário receberá uma notificação por email</li>
              <li>• A data de expiração pode ser alterada posteriormente</li>
              <li>• Licenças expiradas são automaticamente desativadas</li>
              <li>• O número de dispositivos pode ser ajustado conforme necessário</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}