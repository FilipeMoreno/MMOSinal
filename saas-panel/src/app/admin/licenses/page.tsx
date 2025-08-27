'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import { 
  Key as KeyIcon, 
  Search as SearchIcon,
  Filter as FilterIcon,
  Plus as PlusIcon,
  MoreVertical as MoreVerticalIcon,
  Edit as EditIcon,
  Trash2 as TrashIcon,
  CheckCircle as CheckCircleIcon,
  XCircle as XCircleIcon,
  AlertTriangle as AlertTriangleIcon,
  Calendar as CalendarIcon,
  User as UserIcon,
  Building as BuildingIcon,
  Smartphone as DeviceIcon
} from 'lucide-react'
import Link from 'next/link'
import { useConfirmationDialog } from '@/components/ui/confirmation-dialog'

interface License {
  id: string
  type: 'BASIC' | 'PREMIUM' | 'ENTERPRISE'
  status: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'CANCELLED'
  validUntil: string
  maxDevices: number
  createdAt: string
  user: {
    id: string
    email: string
    name: string | null
  }
  school: {
    id: string
    name: string
  } | null
  _count: {
    activations: number
  }
}

const fetchLicenses = async (search?: string, status?: string, type?: string): Promise<License[]> => {
  const params = new URLSearchParams()
  if (search) params.append('search', search)
  if (status && status !== 'all') params.append('status', status)
  if (type && type !== 'all') params.append('type', type)
  
  const response = await fetch(`/api/admin/licenses?${params.toString()}`)
  if (!response.ok) {
    throw new Error('Failed to fetch licenses')
  }
  return response.json()
}

const deleteLicense = async (licenseId: string): Promise<void> => {
  const response = await fetch(`/api/admin/licenses/${licenseId}`, {
    method: 'DELETE'
  })
  
  if (!response.ok) {
    throw new Error('Failed to delete license')
  }
}

const updateLicenseStatus = async (licenseId: string, status: string): Promise<void> => {
  const response = await fetch(`/api/admin/licenses/${licenseId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  })
  
  if (!response.ok) {
    throw new Error('Failed to update license status')
  }
}

const getStatusBadgeColor = (status: string) => {
  switch (status) {
    case 'ACTIVE':
      return 'bg-success-100 text-success-800'
    case 'EXPIRED':
      return 'bg-danger-100 text-danger-800'
    case 'SUSPENDED':
      return 'bg-warning-100 text-warning-800'
    case 'CANCELLED':
      return 'bg-gray-100 text-gray-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'ACTIVE':
      return CheckCircleIcon
    case 'EXPIRED':
      return XCircleIcon
    case 'SUSPENDED':
      return AlertTriangleIcon
    default:
      return XCircleIcon
  }
}

const getTypeBadgeColor = (type: string) => {
  switch (type) {
    case 'ENTERPRISE':
      return 'bg-primary-100 text-primary-800'
    case 'PREMIUM':
      return 'bg-warning-100 text-warning-800'
    case 'BASIC':
      return 'bg-gray-100 text-gray-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

const isExpiringSoon = (validUntil: string) => {
  const expiryDate = new Date(validUntil)
  const thirtyDaysFromNow = new Date()
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)
  return expiryDate <= thirtyDaysFromNow && expiryDate > new Date()
}

export default function AdminLicensesPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [selectedLicenses, setSelectedLicenses] = useState<string[]>([])
  const [showActions, setShowActions] = useState<string | null>(null)
  const { confirm, Dialog } = useConfirmationDialog()

  // Handle URL parameters for filtering
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const searchParam = urlParams.get('search')
    const statusParam = urlParams.get('status')
    const typeParam = urlParams.get('type')

    if (searchParam) setSearch(searchParam)
    if (statusParam) setStatusFilter(statusParam)
    if (typeParam) setTypeFilter(typeParam)
  }, [])

  // Update URL when filters change
  const updateURL = (newSearch: string, newStatus: string, newType: string) => {
    const url = new URL(window.location.href)
    
    if (newSearch) {
      url.searchParams.set('search', newSearch)
    } else {
      url.searchParams.delete('search')
    }
    
    if (newStatus && newStatus !== 'all') {
      url.searchParams.set('status', newStatus)
    } else {
      url.searchParams.delete('status')
    }
    
    if (newType && newType !== 'all') {
      url.searchParams.set('type', newType)
    } else {
      url.searchParams.delete('type')
    }
    
    window.history.replaceState({}, '', url.toString())
  }

  // Update URL whenever filters change
  useEffect(() => {
    updateURL(search, statusFilter, typeFilter)
  }, [search, statusFilter, typeFilter])

  const { data: licenses = [], isLoading, error } = useQuery({
    queryKey: ['admin-licenses', search, statusFilter, typeFilter],
    queryFn: () => fetchLicenses(search, statusFilter, typeFilter),
    refetchInterval: 30000
  })

  const deleteMutation = useMutation({
    mutationFn: deleteLicense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-licenses'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      setShowActions(null)
    }
  })

  const statusUpdateMutation = useMutation({
    mutationFn: ({ licenseId, status }: { licenseId: string; status: string }) => 
      updateLicenseStatus(licenseId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-licenses'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      setShowActions(null)
    }
  })

  const handleDeleteLicense = (licenseId: string) => {
    confirm({
      title: 'Excluir Licença',
      description: 'Tem certeza que deseja excluir esta licença? Esta ação não pode ser desfeita e o usuário perderá o acesso aos serviços.',
      confirmText: 'Excluir',
      variant: 'destructive',
      onConfirm: () => deleteMutation.mutate(licenseId)
    })
  }

  const handleStatusChange = (licenseId: string, newStatus: string) => {
    const statusNames = {
      'ACTIVE': 'Ativa',
      'SUSPENDED': 'Suspensa',
      'EXPIRED': 'Expirada',
      'CANCELLED': 'Cancelada'
    }
    confirm({
      title: 'Alterar Status da Licença',
      description: `Tem certeza que deseja alterar o status desta licença para "${statusNames[newStatus as keyof typeof statusNames]}"? Isso pode afetar o acesso do usuário aos serviços.`,
      confirmText: 'Alterar',
      onConfirm: () => statusUpdateMutation.mutate({ licenseId, status: newStatus })
    })
  }

  const toggleLicenseSelection = (licenseId: string) => {
    setSelectedLicenses(prev => 
      prev.includes(licenseId) 
        ? prev.filter(id => id !== licenseId)
        : [...prev, licenseId]
    )
  }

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
        <div className="text-danger-600 mb-4">Erro ao carregar licenças</div>
        <button 
          onClick={() => window.location.reload()} 
          className="btn-primary"
        >
          Tentar novamente
        </button>
      </div>
    )
  }

  const expiringSoon = licenses.filter(l => l.status === 'ACTIVE' && isExpiringSoon(l.validUntil))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Gerenciar Licenças
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {licenses.length} licenças encontradas
            {expiringSoon.length > 0 && (
              <span className="text-warning-600 ml-2">
                • {expiringSoon.length} expirando em 30 dias
              </span>
            )}
          </p>
        </div>
        
        <Link href="/admin/licenses/create" className="btn-primary">
          <PlusIcon className="h-4 w-4 mr-2" />
          Criar Licença
        </Link>
      </div>

      {/* Quick Filter Links */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => {
            setSearch('')
            setStatusFilter('all')
            setTypeFilter('all')
          }}
          className={`px-3 py-1 text-sm rounded-full border transition-colors ${
            search === '' && statusFilter === 'all' && typeFilter === 'all'
              ? 'bg-primary-100 text-primary-700 border-primary-300'
              : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
          }`}
        >
          Todas as licenças
        </button>
        
        <button
          onClick={() => {
            setSearch('')
            setStatusFilter('expiring')
            setTypeFilter('all')
          }}
          className={`px-3 py-1 text-sm rounded-full border transition-colors ${
            statusFilter === 'expiring'
              ? 'bg-warning-100 text-warning-700 border-warning-300'
              : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
          }`}
        >
          Expirando em breve ({expiringSoon.length})
        </button>
        
        <button
          onClick={() => {
            setSearch('')
            setStatusFilter('ACTIVE')
            setTypeFilter('all')
          }}
          className={`px-3 py-1 text-sm rounded-full border transition-colors ${
            statusFilter === 'ACTIVE'
              ? 'bg-success-100 text-success-700 border-success-300'
              : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
          }`}
        >
          Ativas ({licenses.filter(l => l.status === 'ACTIVE').length})
        </button>
        
        <button
          onClick={() => {
            setSearch('')
            setStatusFilter('EXPIRED')
            setTypeFilter('all')
          }}
          className={`px-3 py-1 text-sm rounded-full border transition-colors ${
            statusFilter === 'EXPIRED'
              ? 'bg-danger-100 text-danger-700 border-danger-300'
              : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
          }`}
        >
          Expiradas ({licenses.filter(l => l.status === 'EXPIRED').length})
        </button>

        {search && (
          <div className="flex items-center px-3 py-1 text-sm bg-blue-100 text-blue-700 border border-blue-300 rounded-full">
            Filtrando por: "{search}"
            <button
              onClick={() => setSearch('')}
              className="ml-2 text-blue-600 hover:text-blue-800"
            >
              ×
            </button>
          </div>
        )}
      </div>

      {/* Alert for expiring licenses */}
      {expiringSoon.length > 0 && (
        <div className="bg-warning-50 border-l-4 border-warning-400 p-4">
          <div className="flex">
            <AlertTriangleIcon className="h-5 w-5 text-warning-400 mr-3 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-warning-800">
                Licenças expirando em breve
              </h3>
              <div className="mt-2 text-sm text-warning-700">
                <p>
                  {expiringSoon.length} licenças ativas irão expirar nos próximos 30 dias.
                  <Link 
                    href="/admin/licenses?status=expiring" 
                    className="font-medium underline hover:text-warning-800 ml-1"
                  >
                    Ver detalhes
                  </Link>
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
            <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por usuário, escola ou ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          {/* Filters */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <FilterIcon className="h-4 w-4 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="all">Todos os status</option>
                <option value="ACTIVE">Ativas</option>
                <option value="EXPIRED">Expiradas</option>
                <option value="SUSPENDED">Suspensas</option>
                <option value="CANCELLED">Canceladas</option>
                <option value="expiring">Expirando em 30 dias</option>
              </select>
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="all">Todos os tipos</option>
              <option value="BASIC">Básica</option>
              <option value="PREMIUM">Premium</option>
              <option value="ENTERPRISE">Enterprise</option>
            </select>
          </div>
        </div>

        {/* Bulk actions */}
        {selectedLicenses.length > 0 && (
          <div className="mt-4 p-4 bg-primary-50 rounded-md">
            <div className="flex items-center justify-between">
              <span className="text-sm text-primary-700">
                {selectedLicenses.length} licenças selecionadas
              </span>
              <div className="space-x-2">
                <button 
                  className="btn-secondary btn-sm"
                  onClick={() => setSelectedLicenses([])}
                >
                  Cancelar
                </button>
                <button 
                  className="btn-warning btn-sm"
                  onClick={() => {
                    if (window.confirm(`Tem certeza que deseja suspender ${selectedLicenses.length} licenças?`)) {
                      selectedLicenses.forEach(licenseId => 
                        statusUpdateMutation.mutate({ licenseId, status: 'SUSPENDED' })
                      )
                      setSelectedLicenses([])
                    }
                  }}
                >
                  Suspender Selecionadas
                </button>
                <button 
                  className="btn-danger btn-sm"
                  onClick={() => {
                    if (window.confirm(`Tem certeza que deseja excluir ${selectedLicenses.length} licenças?`)) {
                      selectedLicenses.forEach(licenseId => deleteMutation.mutate(licenseId))
                      setSelectedLicenses([])
                    }
                  }}
                >
                  Excluir Selecionadas
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Licenses table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedLicenses.length === licenses.length && licenses.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedLicenses(licenses.map(l => l.id))
                      } else {
                        setSelectedLicenses([])
                      }
                    }}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Usuário
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tipo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Dispositivos
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Válida até
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {licenses.map((license) => {
                const StatusIcon = getStatusIcon(license.status)
                const isExpiring = license.status === 'ACTIVE' && isExpiringSoon(license.validUntil)
                
                return (
                  <tr key={license.id} className={`hover:bg-gray-50 ${isExpiring ? 'bg-warning-50' : ''}`}>
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedLicenses.includes(license.id)}
                        onChange={() => toggleLicenseSelection(license.id)}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                            <UserIcon className="h-5 w-5 text-primary-600" />
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {license.user.name || 'Sem nome'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {license.user.email}
                          </div>
                          {license.school && (
                            <div className="text-xs text-gray-400 flex items-center mt-1">
                              <BuildingIcon className="h-3 w-3 mr-1" />
                              {license.school.name}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getTypeBadgeColor(license.type)}`}>
                        {license.type === 'BASIC' ? 'Básica' : 
                         license.type === 'PREMIUM' ? 'Premium' : 'Enterprise'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <StatusIcon className={`h-4 w-4 mr-2 ${
                          license.status === 'ACTIVE' ? 'text-success-600' :
                          license.status === 'EXPIRED' ? 'text-danger-600' :
                          license.status === 'SUSPENDED' ? 'text-warning-600' :
                          'text-gray-600'
                        }`} />
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeColor(license.status)}`}>
                          {license.status === 'ACTIVE' ? 'Ativa' :
                           license.status === 'EXPIRED' ? 'Expirada' :
                           license.status === 'SUSPENDED' ? 'Suspensa' : 'Cancelada'}
                        </span>
                        {isExpiring && (
                          <AlertTriangleIcon className="h-4 w-4 text-warning-600 ml-2" />
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div className="flex items-center">
                        <DeviceIcon className="h-4 w-4 mr-2 text-gray-400" />
                        {license._count.activations}/{license.maxDevices}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <div className="flex items-center">
                        <CalendarIcon className="h-3 w-3 mr-1" />
                        <span className={isExpiring ? 'text-warning-600 font-medium' : ''}>
                          {new Date(license.validUntil).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      <div className="relative">
                        <button
                          onClick={() => setShowActions(showActions === license.id ? null : license.id)}
                          className="text-gray-400 hover:text-gray-600 p-1"
                        >
                          <MoreVerticalIcon className="h-4 w-4" />
                        </button>
                        
                        {showActions === license.id && (
                          <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 border">
                            <div className="py-1">
                              <Link
                                href={`/admin/licenses/${license.id}/edit`}
                                className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              >
                                <EditIcon className="h-4 w-4 mr-2" />
                                Editar Licença
                              </Link>
                              
                              {license.status !== 'ACTIVE' && (
                                <button
                                  onClick={() => handleStatusChange(license.id, 'ACTIVE')}
                                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                >
                                  <CheckCircleIcon className="h-4 w-4 mr-2" />
                                  Ativar
                                </button>
                              )}
                              
                              {license.status !== 'SUSPENDED' && (
                                <button
                                  onClick={() => handleStatusChange(license.id, 'SUSPENDED')}
                                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                >
                                  <AlertTriangleIcon className="h-4 w-4 mr-2" />
                                  Suspender
                                </button>
                              )}
                              
                              <div className="border-t border-gray-100"></div>
                              <button
                                onClick={() => handleDeleteLicense(license.id)}
                                className="flex items-center w-full px-4 py-2 text-sm text-danger-600 hover:bg-danger-50"
                              >
                                <TrashIcon className="h-4 w-4 mr-2" />
                                Excluir Licença
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
              
              {licenses.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <KeyIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-sm font-medium text-gray-900 mb-2">Nenhuma licença encontrada</h3>
                    <p className="text-sm text-gray-500">
                      Tente ajustar os filtros ou criar uma nova licença.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      
      <Dialog />
    </div>
  )
}