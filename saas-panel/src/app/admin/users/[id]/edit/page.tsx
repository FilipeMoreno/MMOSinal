'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useQuery, useMutation } from '@tanstack/react-query'
import { ArrowLeft, User, Mail, Shield, Calendar, Ticket, Key } from 'lucide-react'
import Link from 'next/link'

interface User {
  id: string
  email: string
  name: string | null
  role: 'USER' | 'ADMIN' | 'SUPPORT'
  createdAt: string
  updatedAt: string
  _count: {
    licenses: number
    tickets: number
    schools: number
  }
}

interface UpdateUserData {
  name: string
  role: 'USER' | 'ADMIN' | 'SUPPORT'
}

const fetchUser = async (id: string): Promise<User> => {
  const response = await fetch(`/api/admin/users/${id}`)
  if (!response.ok) {
    throw new Error('Failed to fetch user')
  }
  return response.json()
}

const updateUser = async (id: string, data: UpdateUserData) => {
  const response = await fetch(`/api/admin/users/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to update user')
  }

  return response.json()
}

export default function EditUserPage() {
  const router = useRouter()
  const params = useParams()
  const userId = params.id as string

  const [formData, setFormData] = useState<UpdateUserData>({
    name: '',
    role: 'USER'
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const { data: user, isLoading, error } = useQuery({
    queryKey: ['admin-user', userId],
    queryFn: () => fetchUser(userId),
    enabled: !!userId
  })

  const updateMutation = useMutation({
    mutationFn: (data: UpdateUserData) => updateUser(userId, data),
    onSuccess: () => {
      router.push('/admin/users')
    },
    onError: (error: Error) => {
      setErrors({ submit: error.message })
    }
  })

  // Initialize form with user data
  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        role: user.role
      })
    }
  }, [user])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    // Validation
    const newErrors: Record<string, string> = {}

    if (!formData.name) newErrors.name = 'Nome é obrigatório'

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    updateMutation.mutate(formData)
  }

  const handleInputChange = (field: keyof UpdateUserData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (error || !user) {
    return (
      <div className="text-center py-12">
        <div className="text-danger-600 mb-4">Erro ao carregar usuário</div>
        <Link href="/admin/users" className="btn-primary">
          Voltar para usuários
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/admin/users"
          className="p-2 hover:bg-gray-100 rounded-md transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Editar Usuário
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Editando dados de {user.name || user.email}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="card space-y-6">
            <h2 className="text-lg font-medium text-gray-900 border-b border-gray-200 pb-3">
              Informações do Usuário
            </h2>

            {/* Error message */}
            {errors.submit && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-600">{errors.submit}</p>
              </div>
            )}

            {/* Email (readonly) */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                <Mail className="inline h-4 w-4 mr-2" />
                Email
              </label>
              <input
                type="email"
                id="email"
                value={user.email}
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500"
                disabled
              />
              <p className="mt-1 text-sm text-gray-500">
                O email não pode ser alterado
              </p>
            </div>

            {/* Name */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                <User className="inline h-4 w-4 mr-2" />
                Nome Completo *
              </label>
              <input
                type="text"
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:ring-primary-500 focus:border-primary-500 ${
                  errors.name ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Nome do usuário"
                disabled={updateMutation.isPending}
              />
              {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
            </div>

            {/* Role */}
            <div>
              <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">
                <Shield className="inline h-4 w-4 mr-2" />
                Papel no Sistema *
              </label>
              <select
                id="role"
                value={formData.role}
                onChange={(e) => handleInputChange('role', e.target.value as 'USER' | 'ADMIN' | 'SUPPORT')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                disabled={updateMutation.isPending}
              >
                <option value="USER">Usuário</option>
                <option value="SUPPORT">Suporte</option>
                <option value="ADMIN">Administrador</option>
              </select>
              <p className="mt-1 text-sm text-gray-500">
                {formData.role === 'USER' && 'Usuário comum com acesso limitado ao sistema'}
                {formData.role === 'SUPPORT' && 'Acesso a tickets de suporte e gerenciamento básico'}
                {formData.role === 'ADMIN' && 'Acesso completo a todas as funcionalidades administrativas'}
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-6 border-t border-gray-200">
              <Link
                href="/admin/users"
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

        {/* User Info Sidebar */}
        <div className="space-y-6">
          {/* User Stats */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Estatísticas
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Key className="h-4 w-4 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-600">Licenças</span>
                </div>
                <span className="text-sm font-medium text-gray-900">
                  {user._count.licenses}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Ticket className="h-4 w-4 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-600">Chamados</span>
                </div>
                <span className="text-sm font-medium text-gray-900">
                  {user._count.tickets}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <User className="h-4 w-4 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-600">Escolas</span>
                </div>
                <span className="text-sm font-medium text-gray-900">
                  {user._count.schools}
                </span>
              </div>
            </div>
          </div>

          {/* User Details */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Informações da Conta
            </h3>
            <div className="space-y-3">
              <div>
                <dt className="text-sm font-medium text-gray-500">Criado em</dt>
                <dd className="text-sm text-gray-900 flex items-center mt-1">
                  <Calendar className="h-3 w-3 mr-1" />
                  {new Date(user.createdAt).toLocaleDateString('pt-BR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </dd>
              </div>
              
              <div>
                <dt className="text-sm font-medium text-gray-500">Última atualização</dt>
                <dd className="text-sm text-gray-900 flex items-center mt-1">
                  <Calendar className="h-3 w-3 mr-1" />
                  {new Date(user.updatedAt).toLocaleDateString('pt-BR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </dd>
              </div>
              
              <div>
                <dt className="text-sm font-medium text-gray-500">ID do Usuário</dt>
                <dd className="text-sm text-gray-900 font-mono break-all mt-1">
                  {user.id}
                </dd>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Ações Rápidas
            </h3>
            <div className="space-y-2">
              <Link
                href={`/admin/licenses?search=${user.email}`}
                className="btn-secondary w-full text-left flex items-center"
              >
                <Key className="h-4 w-4 mr-2" />
                Ver Licenças
              </Link>
              <Link
                href={`/admin/tickets?search=${user.email}`}
                className="btn-secondary w-full text-left flex items-center"
              >
                <Ticket className="h-4 w-4 mr-2" />
                Ver Chamados
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}