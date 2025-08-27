'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { 
  Cloud as CloudIcon, 
  Search as SearchIcon,
  Filter as FilterIcon,
  Download as DownloadIcon,
  Trash2 as TrashIcon,
  MoreVertical as MoreVerticalIcon,
  CheckCircle as CheckCircleIcon,
  XCircle as XCircleIcon,
  Clock as ClockIcon,
  AlertTriangle as AlertTriangleIcon,
  Calendar as CalendarIcon,
  User as UserIcon,
  Building as BuildingIcon,
  HardDrive as HardDriveIcon,
  File as FileIcon
} from 'lucide-react'

interface Backup {
  id: string
  name: string
  description: string | null
  fileUrl: string
  fileSize: string
  status: 'PENDING' | 'UPLOADING' | 'COMPLETED' | 'FAILED' | 'EXPIRED'
  uploadedAt: string
  expiresAt: string | null
  user: {
    id: string
    email: string
    name: string | null
  }
  school: {
    id: string
    name: string
  } | null
}

const fetchBackups = async (search?: string, status?: string): Promise<Backup[]> => {
  const params = new URLSearchParams()
  if (search) params.append('search', search)
  if (status && status !== 'all') params.append('status', status)
  
  const response = await fetch(`/api/admin/backups?${params.toString()}`)
  if (!response.ok) {
    throw new Error('Failed to fetch backups')
  }
  return response.json()
}

const deleteBackup = async (backupId: string): Promise<void> => {
  const response = await fetch(`/api/admin/backups/${backupId}`, {
    method: 'DELETE'
  })
  
  if (!response.ok) {
    throw new Error('Failed to delete backup')
  }
}

const downloadBackup = async (backupId: string, fileName: string): Promise<void> => {
  const response = await fetch(`/api/admin/backups/${backupId}/download`)
  
  if (!response.ok) {
    throw new Error('Failed to download backup')
  }
  
  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  window.URL.revokeObjectURL(url)
  document.body.removeChild(a)
}

const getStatusBadgeColor = (status: string) => {
  switch (status) {
    case 'COMPLETED':
      return 'bg-success-100 text-success-800'
    case 'UPLOADING':
    case 'PENDING':
      return 'bg-warning-100 text-warning-800'
    case 'FAILED':
      return 'bg-danger-100 text-danger-800'
    case 'EXPIRED':
      return 'bg-gray-100 text-gray-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'COMPLETED':
      return CheckCircleIcon
    case 'UPLOADING':
    case 'PENDING':
      return ClockIcon
    case 'FAILED':
      return XCircleIcon
    case 'EXPIRED':
      return AlertTriangleIcon
    default:
      return ClockIcon
  }
}

const formatFileSize = (sizeStr: string) => {
  const size = parseFloat(sizeStr)
  if (size < 1024) return `${size.toFixed(1)} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  if (size < 1024 * 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`
  return `${(size / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

const isExpiringSoon = (expiresAt: string | null) => {
  if (!expiresAt) return false
  const expiryDate = new Date(expiresAt)
  const sevenDaysFromNow = new Date()
  sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7)
  return expiryDate <= sevenDaysFromNow && expiryDate > new Date()
}

const getTimeAgo = (dateString: string) => {
  const date = new Date(dateString)
  const now = new Date()
  const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))
  
  if (diffInHours < 1) return 'Há menos de 1h'
  if (diffInHours < 24) return `Há ${diffInHours}h`
  
  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 7) return `Há ${diffInDays} dia(s)`
  if (diffInDays < 30) return `Há ${Math.floor(diffInDays / 7)} semana(s)`
  
  return date.toLocaleDateString('pt-BR')
}

export default function AdminBackupsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedBackups, setSelectedBackups] = useState<string[]>([])
  const [showActions, setShowActions] = useState<string | null>(null)

  const { data: backups = [], isLoading, error } = useQuery({
    queryKey: ['admin-backups', search, statusFilter],
    queryFn: () => fetchBackups(search, statusFilter),
    refetchInterval: 30000
  })

  const deleteMutation = useMutation({
    mutationFn: deleteBackup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-backups'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      setShowActions(null)
    }
  })

  const downloadMutation = useMutation({
    mutationFn: ({ backupId, fileName }: { backupId: string; fileName: string }) => 
      downloadBackup(backupId, fileName),
    onSuccess: () => {
      setShowActions(null)
    }
  })

  const handleDeleteBackup = (backupId: string) => {
    if (confirm('Tem certeza que deseja excluir este backup? Esta ação não pode ser desfeita.')) {
      deleteMutation.mutate(backupId)
    }
  }

  const handleDownloadBackup = (backupId: string, fileName: string) => {
    downloadMutation.mutate({ backupId, fileName })
  }

  const toggleBackupSelection = (backupId: string) => {
    setSelectedBackups(prev => 
      prev.includes(backupId) 
        ? prev.filter(id => id !== backupId)
        : [...prev, backupId]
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
        <div className="text-danger-600 mb-4">Erro ao carregar backups</div>
        <button 
          onClick={() => window.location.reload()} 
          className="btn-primary"
        >
          Tentar novamente
        </button>
      </div>
    )
  }

  const expiringSoon = backups.filter(b => b.status === 'COMPLETED' && isExpiringSoon(b.expiresAt))
  const failedBackups = backups.filter(b => b.status === 'FAILED')
  const totalStorage = backups
    .filter(b => b.status === 'COMPLETED')
    .reduce((total, b) => total + parseFloat(b.fileSize), 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Gerenciar Backups na Nuvem
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {backups.length} backups encontrados
            {expiringSoon.length > 0 && (
              <span className="text-warning-600 ml-2">
                • {expiringSoon.length} expirando em breve
              </span>
            )}
            {failedBackups.length > 0 && (
              <span className="text-danger-600 ml-2">
                • {failedBackups.length} com falha
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Alerts */}
      {(expiringSoon.length > 0 || failedBackups.length > 0) && (
        <div className="space-y-4">
          {expiringSoon.length > 0 && (
            <div className="bg-warning-50 border-l-4 border-warning-400 p-4">
              <div className="flex">
                <AlertTriangleIcon className="h-5 w-5 text-warning-400 mr-3 mt-0.5" />
                <div>
                  <h3 className="text-sm font-medium text-warning-800">
                    Backups expirando em breve
                  </h3>
                  <div className="mt-2 text-sm text-warning-700">
                    <p>
                      {expiringSoon.length} backups irão expirar nos próximos 7 dias.
                      Considere fazer o download ou renovar o armazenamento.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {failedBackups.length > 0 && (
            <div className="bg-danger-50 border-l-4 border-danger-400 p-4">
              <div className="flex">
                <XCircleIcon className="h-5 w-5 text-danger-400 mr-3 mt-0.5" />
                <div>
                  <h3 className="text-sm font-medium text-danger-800">
                    Backups com falha
                  </h3>
                  <div className="mt-2 text-sm text-danger-700">
                    <p>
                      {failedBackups.length} backups falharam no upload.
                      Verifique os logs e considere tentar novamente.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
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
              placeholder="Buscar por nome, usuário ou escola..."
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
                <option value="COMPLETED">Concluídos</option>
                <option value="UPLOADING">Upload em andamento</option>
                <option value="PENDING">Pendentes</option>
                <option value="FAILED">Com falha</option>
                <option value="EXPIRED">Expirados</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bulk actions */}
        {selectedBackups.length > 0 && (
          <div className="mt-4 p-4 bg-primary-50 rounded-md">
            <div className="flex items-center justify-between">
              <span className="text-sm text-primary-700">
                {selectedBackups.length} backups selecionados
              </span>
              <div className="space-x-2">
                <button 
                  className="btn-secondary btn-sm"
                  onClick={() => setSelectedBackups([])}
                >
                  Cancelar
                </button>
                <button 
                  className="btn-danger btn-sm"
                  onClick={() => {
                    if (confirm(`Tem certeza que deseja excluir ${selectedBackups.length} backups?`)) {
                      selectedBackups.forEach(backupId => deleteMutation.mutate(backupId))
                      setSelectedBackups([])
                    }
                  }}
                >
                  Excluir Selecionados
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Storage stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 bg-success-100 rounded-md flex items-center justify-center">
                <CloudIcon className="h-4 w-4 text-success-600" />
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">Concluídos</p>
              <p className="text-lg font-semibold text-gray-900">
                {backups.filter(b => b.status === 'COMPLETED').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 bg-warning-100 rounded-md flex items-center justify-center">
                <ClockIcon className="h-4 w-4 text-warning-600" />
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">Em Progresso</p>
              <p className="text-lg font-semibold text-gray-900">
                {backups.filter(b => ['UPLOADING', 'PENDING'].includes(b.status)).length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 bg-danger-100 rounded-md flex items-center justify-center">
                <XCircleIcon className="h-4 w-4 text-danger-600" />
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">Com Falha</p>
              <p className="text-lg font-semibold text-gray-900">
                {failedBackups.length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 bg-primary-100 rounded-md flex items-center justify-center">
                <HardDriveIcon className="h-4 w-4 text-primary-600" />
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">Armazenamento</p>
              <p className="text-lg font-semibold text-gray-900">
                {formatFileSize(totalStorage.toString())}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Backups table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedBackups.length === backups.length && backups.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedBackups(backups.map(b => b.id))
                      } else {
                        setSelectedBackups([])
                      }
                    }}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Backup
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Usuário
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tamanho
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Criado em
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Expira em
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {backups.map((backup) => {
                const StatusIcon = getStatusIcon(backup.status)
                const isExpiring = backup.status === 'COMPLETED' && isExpiringSoon(backup.expiresAt)
                
                return (
                  <tr key={backup.id} className={`hover:bg-gray-50 ${isExpiring ? 'bg-warning-50' : backup.status === 'FAILED' ? 'bg-danger-50' : ''}`}>
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedBackups.includes(backup.id)}
                        onChange={() => toggleBackupSelection(backup.id)}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-start">
                        <div className="flex-shrink-0 mr-3">
                          <FileIcon className="h-5 w-5 text-gray-400 mt-0.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-gray-900 line-clamp-1">
                            {backup.name}
                          </div>
                          {backup.description && (
                            <p className="text-sm text-gray-500 line-clamp-2 mt-1">
                              {backup.description}
                            </p>
                          )}
                          {backup.school && (
                            <div className="flex items-center mt-1 text-xs text-gray-400">
                              <BuildingIcon className="h-3 w-3 mr-1" />
                              {backup.school.name}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-8 w-8">
                          <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center">
                            <UserIcon className="h-4 w-4 text-primary-600" />
                          </div>
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            {backup.user.name || 'Sem nome'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {backup.user.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div className="flex items-center">
                        <HardDriveIcon className="h-4 w-4 mr-2 text-gray-400" />
                        {formatFileSize(backup.fileSize)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <StatusIcon className={`h-4 w-4 mr-2 ${
                          backup.status === 'COMPLETED' ? 'text-success-600' :
                          backup.status === 'FAILED' ? 'text-danger-600' :
                          'text-warning-600'
                        }`} />
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeColor(backup.status)}`}>
                          {backup.status === 'COMPLETED' ? 'Concluído' :
                           backup.status === 'UPLOADING' ? 'Enviando' :
                           backup.status === 'PENDING' ? 'Pendente' :
                           backup.status === 'FAILED' ? 'Falha' : 'Expirado'}
                        </span>
                        {isExpiring && (
                          <AlertTriangleIcon className="h-4 w-4 text-warning-600 ml-2" />
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <div className="flex items-center">
                        <CalendarIcon className="h-3 w-3 mr-1" />
                        {getTimeAgo(backup.uploadedAt)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <div className="flex items-center">
                        <CalendarIcon className="h-3 w-3 mr-1" />
                        <span className={isExpiring ? 'text-warning-600 font-medium' : ''}>
                          {backup.expiresAt 
                            ? new Date(backup.expiresAt).toLocaleDateString('pt-BR')
                            : 'Nunca'
                          }
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      <div className="relative">
                        <button
                          onClick={() => setShowActions(showActions === backup.id ? null : backup.id)}
                          className="text-gray-400 hover:text-gray-600 p-1"
                        >
                          <MoreVerticalIcon className="h-4 w-4" />
                        </button>
                        
                        {showActions === backup.id && (
                          <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 border">
                            <div className="py-1">
                              {backup.status === 'COMPLETED' && (
                                <button
                                  onClick={() => handleDownloadBackup(backup.id, backup.name)}
                                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                >
                                  <DownloadIcon className="h-4 w-4 mr-2" />
                                  Download
                                </button>
                              )}
                              
                              <div className="border-t border-gray-100"></div>
                              <button
                                onClick={() => handleDeleteBackup(backup.id)}
                                className="flex items-center w-full px-4 py-2 text-sm text-danger-600 hover:bg-danger-50"
                              >
                                <TrashIcon className="h-4 w-4 mr-2" />
                                Excluir Backup
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
              
              {backups.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <CloudIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-sm font-medium text-gray-900 mb-2">Nenhum backup encontrado</h3>
                    <p className="text-sm text-gray-500">
                      Tente ajustar os filtros para encontrar backups.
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