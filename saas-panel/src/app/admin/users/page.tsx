'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import { 
  Users as UsersIcon, 
  Search as SearchIcon,
  Filter as FilterIcon,
  Plus as PlusIcon,
  MoreVertical as MoreVerticalIcon,
  Edit as EditIcon,
  Trash2 as TrashIcon,
  ShieldCheck as ShieldCheckIcon,
  User as UserIcon,
  Mail as MailIcon,
  Calendar as CalendarIcon
} from 'lucide-react'
import Link from 'next/link'
import { useConfirmationDialog } from '@/components/ui/confirmation-dialog'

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

const fetchUsers = async (search?: string, role?: string): Promise<User[]> => {
  const params = new URLSearchParams()
  if (search) params.append('search', search)
  if (role && role !== 'all') params.append('role', role)
  
  const response = await fetch(`/api/admin/users?${params.toString()}`)
  if (!response.ok) {
    throw new Error('Failed to fetch users')
  }
  return response.json()
}

const deleteUser = async (userId: string): Promise<void> => {
  const response = await fetch(`/api/admin/users/${userId}`, {
    method: 'DELETE'
  })
  
  if (!response.ok) {
    throw new Error('Failed to delete user')
  }
}

const updateUserRole = async (userId: string, role: string): Promise<void> => {
  const response = await fetch(`/api/admin/users/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role })
  })
  
  if (!response.ok) {
    throw new Error('Failed to update user role')
  }
}

const getRoleBadgeColor = (role: string) => {
  switch (role) {
    case 'ADMIN':
      return 'bg-danger-100 text-danger-800'
    case 'SUPPORT':
      return 'bg-warning-100 text-warning-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

const getRoleIcon = (role: string) => {
  switch (role) {
    case 'ADMIN':
      return ShieldCheckIcon
    case 'SUPPORT':
      return UsersIcon
    default:
      return UserIcon
  }
}

export default function AdminUsersPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [showActions, setShowActions] = useState<string | null>(null)
  const { confirm, Dialog } = useConfirmationDialog()

  // Handle URL parameters for filtering
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const searchParam = urlParams.get('search')
    const roleParam = urlParams.get('role')

    if (searchParam) setSearch(searchParam)
    if (roleParam) setRoleFilter(roleParam)
  }, [])

  // Update URL when filters change
  const updateURL = (newSearch: string, newRole: string) => {
    const url = new URL(window.location.href)
    
    if (newSearch) {
      url.searchParams.set('search', newSearch)
    } else {
      url.searchParams.delete('search')
    }
    
    if (newRole && newRole !== 'all') {
      url.searchParams.set('role', newRole)
    } else {
      url.searchParams.delete('role')
    }
    
    window.history.replaceState({}, '', url.toString())
  }

  // Update URL whenever filters change
  useEffect(() => {
    updateURL(search, roleFilter)
  }, [search, roleFilter])

  const { data: users = [], isLoading, error } = useQuery({
    queryKey: ['admin-users', search, roleFilter],
    queryFn: () => fetchUsers(search, roleFilter),
    refetchInterval: 30000
  })

  const deleteMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      setShowActions(null)
    }
  })

  const roleUpdateMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) => 
      updateUserRole(userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      setShowActions(null)
    }
  })

  const handleDeleteUser = (userId: string) => {
    confirm({
      title: 'Excluir Usuário',
      description: 'Tem certeza que deseja excluir este usuário? Esta ação não pode ser desfeita e todos os dados relacionados serão perdidos.',
      confirmText: 'Excluir',
      variant: 'destructive',
      onConfirm: () => deleteMutation.mutate(userId)
    })
  }

  const handleRoleChange = (userId: string, newRole: string) => {
    const roleNames = {
      'ADMIN': 'Administrador',
      'SUPPORT': 'Suporte', 
      'USER': 'Usuário'
    }
    confirm({
      title: 'Alterar Papel do Usuário',
      description: `Tem certeza que deseja alterar o papel deste usuário para ${roleNames[newRole as keyof typeof roleNames]}? Isso pode afetar as permissões do usuário no sistema.`,
      confirmText: 'Alterar',
      onConfirm: () => roleUpdateMutation.mutate({ userId, role: newRole })
    })
  }

  const toggleUserSelection = (userId: string) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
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
        <div className="text-danger-600 mb-4">Erro ao carregar usuários</div>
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
            Gerenciar Usuários
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {users.length} usuários encontrados
          </p>
        </div>
        
        <Link href="/admin/users/create" className="btn-primary">
          <PlusIcon className="h-4 w-4 mr-2" />
          Criar Usuário
        </Link>
      </div>

      {/* Filters and search */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nome ou email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          {/* Role filter */}
          <div className="flex items-center gap-2">
            <FilterIcon className="h-4 w-4 text-gray-400" />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="all">Todos os papéis</option>
              <option value="USER">Usuários</option>
              <option value="ADMIN">Administradores</option>
              <option value="SUPPORT">Suporte</option>
            </select>
          </div>
        </div>

        {/* Bulk actions */}
        {selectedUsers.length > 0 && (
          <div className="mt-4 p-4 bg-primary-50 rounded-md">
            <div className="flex items-center justify-between">
              <span className="text-sm text-primary-700">
                {selectedUsers.length} usuários selecionados
              </span>
              <div className="space-x-2">
                <button 
                  className="btn-secondary btn-sm"
                  onClick={() => setSelectedUsers([])}
                >
                  Cancelar
                </button>
                <button 
                  className="btn-danger btn-sm"
                  onClick={() => {
                    confirm({
                      title: 'Excluir Usuários Selecionados',
                      description: `Tem certeza que deseja excluir ${selectedUsers.length} usuário(s)? Esta ação não pode ser desfeita e todos os dados relacionados serão perdidos.`,
                      confirmText: 'Excluir Todos',
                      variant: 'destructive',
                      onConfirm: () => {
                        selectedUsers.forEach(userId => deleteMutation.mutate(userId))
                        setSelectedUsers([])
                      }
                    })
                  }}
                >
                  Excluir Selecionados
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Users table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedUsers.length === users.length && users.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedUsers(users.map(u => u.id))
                      } else {
                        setSelectedUsers([])
                      }
                    }}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Usuário
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Papel
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Licenças
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Chamados
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Criado em
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.map((user) => {
                const RoleIcon = getRoleIcon(user.role)
                return (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedUsers.includes(user.id)}
                        onChange={() => toggleUserSelection(user.id)}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                            <span className="text-sm font-medium text-primary-600">
                              {(user.name || user.email).charAt(0).toUpperCase()}
                            </span>
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {user.name || 'Sem nome'}
                          </div>
                          <div className="text-sm text-gray-500 flex items-center">
                            <MailIcon className="h-3 w-3 mr-1" />
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <RoleIcon className="h-4 w-4 mr-2 text-gray-400" />
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRoleBadgeColor(user.role)}`}>
                          {user.role === 'ADMIN' ? 'Administrador' : 
                           user.role === 'SUPPORT' ? 'Suporte' : 'Usuário'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {user._count.licenses}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {user._count.tickets}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 flex items-center">
                      <CalendarIcon className="h-3 w-3 mr-1" />
                      {new Date(user.createdAt).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      <div className="relative">
                        <button
                          onClick={() => setShowActions(showActions === user.id ? null : user.id)}
                          className="text-gray-400 hover:text-gray-600 p-1"
                        >
                          <MoreVerticalIcon className="h-4 w-4" />
                        </button>
                        
                        {showActions === user.id && (
                          <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 border">
                            <div className="py-1">
                              <Link
                                href={`/admin/users/${user.id}/edit`}
                                className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              >
                                <EditIcon className="h-4 w-4 mr-2" />
                                Editar Usuário
                              </Link>
                              
                              {user.role !== 'ADMIN' && (
                                <button
                                  onClick={() => handleRoleChange(user.id, 'ADMIN')}
                                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                >
                                  <ShieldCheckIcon className="h-4 w-4 mr-2" />
                                  Tornar Admin
                                </button>
                              )}
                              
                              {user.role !== 'SUPPORT' && (
                                <button
                                  onClick={() => handleRoleChange(user.id, 'SUPPORT')}
                                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                >
                                  <UsersIcon className="h-4 w-4 mr-2" />
                                  Tornar Suporte
                                </button>
                              )}
                              
                              {user.role !== 'USER' && (
                                <button
                                  onClick={() => handleRoleChange(user.id, 'USER')}
                                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                >
                                  <UserIcon className="h-4 w-4 mr-2" />
                                  Tornar Usuário
                                </button>
                              )}
                              
                              <div className="border-t border-gray-100"></div>
                              <button
                                onClick={() => handleDeleteUser(user.id)}
                                className="flex items-center w-full px-4 py-2 text-sm text-danger-600 hover:bg-danger-50"
                              >
                                <TrashIcon className="h-4 w-4 mr-2" />
                                Excluir Usuário
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
              
              {users.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <UsersIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-sm font-medium text-gray-900 mb-2">Nenhum usuário encontrado</h3>
                    <p className="text-sm text-gray-500">
                      Tente ajustar os filtros ou criar um novo usuário.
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