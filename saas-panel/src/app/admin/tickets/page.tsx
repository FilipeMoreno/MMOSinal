'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import { 
  Ticket as TicketIcon, 
  Search as SearchIcon,
  Filter as FilterIcon,
  MoreVertical as MoreVerticalIcon,
  Edit as EditIcon,
  Check as CheckIcon,
  X as XIcon,
  AlertTriangle as AlertTriangleIcon,
  Clock as ClockIcon,
  User as UserIcon,
  Calendar as CalendarIcon,
  MessageSquare as MessageSquareIcon,
  Tag as TagIcon
} from 'lucide-react'
import Link from 'next/link'

interface Ticket {
  id: string
  title: string
  description: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  category: 'GENERAL' | 'TECHNICAL' | 'BILLING' | 'LICENSE' | 'BACKUP'
  createdAt: string
  updatedAt: string
  closedAt: string | null
  user: {
    id: string
    email: string
    name: string | null
  }
  _count: {
    messages: number
  }
}

const fetchTickets = async (search?: string, status?: string, priority?: string, category?: string): Promise<Ticket[]> => {
  const params = new URLSearchParams()
  if (search) params.append('search', search)
  if (status && status !== 'all') params.append('status', status)
  if (priority && priority !== 'all') params.append('priority', priority)
  if (category && category !== 'all') params.append('category', category)
  
  const response = await fetch(`/api/admin/tickets?${params.toString()}`)
  if (!response.ok) {
    throw new Error('Failed to fetch tickets')
  }
  return response.json()
}

const updateTicketStatus = async (ticketId: string, status: string): Promise<void> => {
  const response = await fetch(`/api/admin/tickets/${ticketId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  })
  
  if (!response.ok) {
    throw new Error('Failed to update ticket status')
  }
}

const updateTicketPriority = async (ticketId: string, priority: string): Promise<void> => {
  const response = await fetch(`/api/admin/tickets/${ticketId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ priority })
  })
  
  if (!response.ok) {
    throw new Error('Failed to update ticket priority')
  }
}

const getPriorityBadgeColor = (priority: string) => {
  switch (priority) {
    case 'URGENT':
      return 'bg-danger-100 text-danger-800'
    case 'HIGH':
      return 'bg-warning-100 text-warning-800'
    case 'MEDIUM':
      return 'bg-primary-100 text-primary-800'
    case 'LOW':
      return 'bg-gray-100 text-gray-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

const getStatusBadgeColor = (status: string) => {
  switch (status) {
    case 'OPEN':
      return 'bg-danger-100 text-danger-800'
    case 'IN_PROGRESS':
      return 'bg-warning-100 text-warning-800'
    case 'RESOLVED':
      return 'bg-success-100 text-success-800'
    case 'CLOSED':
      return 'bg-gray-100 text-gray-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

const getCategoryBadgeColor = (category: string) => {
  switch (category) {
    case 'TECHNICAL':
      return 'bg-primary-100 text-primary-800'
    case 'BILLING':
      return 'bg-warning-100 text-warning-800'
    case 'LICENSE':
      return 'bg-success-100 text-success-800'
    case 'BACKUP':
      return 'bg-indigo-100 text-indigo-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

const getPriorityIcon = (priority: string) => {
  switch (priority) {
    case 'URGENT':
    case 'HIGH':
      return AlertTriangleIcon
    case 'MEDIUM':
      return ClockIcon
    default:
      return ClockIcon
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

export default function AdminTicketsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [selectedTickets, setSelectedTickets] = useState<string[]>([])
  const [showActions, setShowActions] = useState<string | null>(null)

  // Handle URL parameters for filtering
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const searchParam = urlParams.get('search')
    const statusParam = urlParams.get('status')
    const priorityParam = urlParams.get('priority')
    const categoryParam = urlParams.get('category')

    if (searchParam) setSearch(searchParam)
    if (statusParam) setStatusFilter(statusParam)
    if (priorityParam) setPriorityFilter(priorityParam)
    if (categoryParam) setCategoryFilter(categoryParam)
  }, [])

  // Update URL when filters change
  const updateURL = (newSearch: string, newStatus: string, newPriority: string, newCategory: string) => {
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
    
    if (newPriority && newPriority !== 'all') {
      url.searchParams.set('priority', newPriority)
    } else {
      url.searchParams.delete('priority')
    }
    
    if (newCategory && newCategory !== 'all') {
      url.searchParams.set('category', newCategory)
    } else {
      url.searchParams.delete('category')
    }
    
    window.history.replaceState({}, '', url.toString())
  }

  // Update URL whenever filters change
  useEffect(() => {
    updateURL(search, statusFilter, priorityFilter, categoryFilter)
  }, [search, statusFilter, priorityFilter, categoryFilter])

  const { data: tickets = [], isLoading, error } = useQuery({
    queryKey: ['admin-tickets', search, statusFilter, priorityFilter, categoryFilter],
    queryFn: () => fetchTickets(search, statusFilter, priorityFilter, categoryFilter),
    refetchInterval: 30000
  })

  const statusUpdateMutation = useMutation({
    mutationFn: ({ ticketId, status }: { ticketId: string; status: string }) => 
      updateTicketStatus(ticketId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tickets'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      setShowActions(null)
    }
  })

  const priorityUpdateMutation = useMutation({
    mutationFn: ({ ticketId, priority }: { ticketId: string; priority: string }) => 
      updateTicketPriority(ticketId, priority),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tickets'] })
      setShowActions(null)
    }
  })

  const handleStatusChange = (ticketId: string, newStatus: string) => {
    statusUpdateMutation.mutate({ ticketId, status: newStatus })
  }

  const handlePriorityChange = (ticketId: string, newPriority: string) => {
    priorityUpdateMutation.mutate({ ticketId, priority: newPriority })
  }

  const toggleTicketSelection = (ticketId: string) => {
    setSelectedTickets(prev => 
      prev.includes(ticketId) 
        ? prev.filter(id => id !== ticketId)
        : [...prev, ticketId]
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
        <div className="text-danger-600 mb-4">Erro ao carregar chamados</div>
        <button 
          onClick={() => window.location.reload()} 
          className="btn-primary"
        >
          Tentar novamente
        </button>
      </div>
    )
  }

  const urgentTickets = tickets.filter(t => t.priority === 'URGENT' && ['OPEN', 'IN_PROGRESS'].includes(t.status))
  const openTickets = tickets.filter(t => ['OPEN', 'IN_PROGRESS'].includes(t.status))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Gerenciar Chamados
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {tickets.length} chamados encontrados
            {urgentTickets.length > 0 && (
              <span className="text-danger-600 ml-2">
                • {urgentTickets.length} urgentes
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Alert for urgent tickets */}
      {urgentTickets.length > 0 && (
        <div className="bg-danger-50 border-l-4 border-danger-400 p-4">
          <div className="flex">
            <AlertTriangleIcon className="h-5 w-5 text-danger-400 mr-3 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-danger-800">
                Chamados urgentes requerem atenção
              </h3>
              <div className="mt-2 text-sm text-danger-700">
                <p>
                  {urgentTickets.length} chamados urgentes estão aguardando atendimento.
                  <Link 
                    href="/admin/tickets?priority=URGENT" 
                    className="font-medium underline hover:text-danger-800 ml-1"
                  >
                    Ver chamados urgentes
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
              placeholder="Buscar por título, descrição ou usuário..."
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
                <option value="OPEN">Abertos</option>
                <option value="IN_PROGRESS">Em Progresso</option>
                <option value="RESOLVED">Resolvidos</option>
                <option value="CLOSED">Fechados</option>
              </select>
            </div>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="all">Todas as prioridades</option>
              <option value="URGENT">Urgente</option>
              <option value="HIGH">Alta</option>
              <option value="MEDIUM">Média</option>
              <option value="LOW">Baixa</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="all">Todas as categorias</option>
              <option value="GENERAL">Geral</option>
              <option value="TECHNICAL">Técnico</option>
              <option value="BILLING">Cobrança</option>
              <option value="LICENSE">Licença</option>
              <option value="BACKUP">Backup</option>
            </select>
          </div>
        </div>

        {/* Quick filters */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => {
              setStatusFilter('all')
              setPriorityFilter('all')
              setCategoryFilter('all')
              setSearch('')
            }}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              statusFilter === 'all' && priorityFilter === 'all' && categoryFilter === 'all' && !search
                ? 'bg-primary-100 text-primary-800 border border-primary-300'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Todos ({tickets.length})
          </button>
          <button
            onClick={() => {
              setStatusFilter('OPEN')
              setPriorityFilter('all')
              setCategoryFilter('all')
            }}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              statusFilter === 'OPEN'
                ? 'bg-danger-100 text-danger-800 border border-danger-300'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Abertos ({tickets.filter(t => t.status === 'OPEN').length})
          </button>
          <button
            onClick={() => {
              setStatusFilter('IN_PROGRESS')
              setPriorityFilter('all')
              setCategoryFilter('all')
            }}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              statusFilter === 'IN_PROGRESS'
                ? 'bg-warning-100 text-warning-800 border border-warning-300'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Em Progresso ({tickets.filter(t => t.status === 'IN_PROGRESS').length})
          </button>
          <button
            onClick={() => {
              setStatusFilter('all')
              setPriorityFilter('URGENT')
              setCategoryFilter('all')
            }}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              priorityFilter === 'URGENT'
                ? 'bg-danger-100 text-danger-800 border border-danger-300'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Urgentes ({urgentTickets.length})
          </button>
        </div>

        {/* Bulk actions */}
        {selectedTickets.length > 0 && (
          <div className="mt-4 p-4 bg-primary-50 rounded-md">
            <div className="flex items-center justify-between">
              <span className="text-sm text-primary-700">
                {selectedTickets.length} chamados selecionados
              </span>
              <div className="space-x-2">
                <button 
                  className="btn-secondary btn-sm"
                  onClick={() => setSelectedTickets([])}
                >
                  Cancelar
                </button>
                <button 
                  className="btn-primary btn-sm"
                  onClick={() => {
                    selectedTickets.forEach(ticketId => 
                      statusUpdateMutation.mutate({ ticketId, status: 'IN_PROGRESS' })
                    )
                    setSelectedTickets([])
                  }}
                >
                  Marcar como Em Progresso
                </button>
                <button 
                  className="btn-success btn-sm"
                  onClick={() => {
                    selectedTickets.forEach(ticketId => 
                      statusUpdateMutation.mutate({ ticketId, status: 'RESOLVED' })
                    )
                    setSelectedTickets([])
                  }}
                >
                  Resolver Selecionados
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 bg-danger-100 rounded-md flex items-center justify-center">
                <TicketIcon className="h-4 w-4 text-danger-600" />
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">Abertos</p>
              <p className="text-lg font-semibold text-gray-900">
                {tickets.filter(t => t.status === 'OPEN').length}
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
                {tickets.filter(t => t.status === 'IN_PROGRESS').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 bg-success-100 rounded-md flex items-center justify-center">
                <CheckIcon className="h-4 w-4 text-success-600" />
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">Resolvidos</p>
              <p className="text-lg font-semibold text-gray-900">
                {tickets.filter(t => t.status === 'RESOLVED').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 bg-danger-100 rounded-md flex items-center justify-center">
                <AlertTriangleIcon className="h-4 w-4 text-danger-600" />
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">Urgentes</p>
              <p className="text-lg font-semibold text-gray-900">
                {urgentTickets.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tickets table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedTickets.length === tickets.length && tickets.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedTickets(tickets.map(t => t.id))
                      } else {
                        setSelectedTickets([])
                      }
                    }}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Chamado
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Usuário
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Prioridade
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Categoria
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Atualizado
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {tickets.map((ticket) => {
                const PriorityIcon = getPriorityIcon(ticket.priority)
                const isUrgent = ticket.priority === 'URGENT'
                
                return (
                  <tr key={ticket.id} className={`hover:bg-gray-50 ${isUrgent && ['OPEN', 'IN_PROGRESS'].includes(ticket.status) ? 'bg-danger-50' : ''}`}>
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedTickets.includes(ticket.id)}
                        onChange={() => toggleTicketSelection(ticket.id)}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-start">
                        <div className="flex-shrink-0 mr-3">
                          <TicketIcon className="h-5 w-5 text-gray-400 mt-0.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link 
                            href={`/admin/tickets/${ticket.id}`}
                            className="text-sm font-medium text-gray-900 hover:text-primary-600 line-clamp-1"
                          >
                            {ticket.title}
                          </Link>
                          <p className="text-sm text-gray-500 line-clamp-2 mt-1">
                            {ticket.description}
                          </p>
                          <div className="flex items-center mt-2 text-xs text-gray-400">
                            <MessageSquareIcon className="h-3 w-3 mr-1" />
                            {ticket._count.messages} mensagem(s)
                          </div>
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
                            {ticket.user.name || 'Sem nome'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {ticket.user.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <PriorityIcon className={`h-4 w-4 mr-2 ${
                          ticket.priority === 'URGENT' ? 'text-danger-600' :
                          ticket.priority === 'HIGH' ? 'text-warning-600' :
                          'text-gray-600'
                        }`} />
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityBadgeColor(ticket.priority)}`}>
                          {ticket.priority === 'URGENT' ? 'Urgente' :
                           ticket.priority === 'HIGH' ? 'Alta' :
                           ticket.priority === 'MEDIUM' ? 'Média' : 'Baixa'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeColor(ticket.status)}`}>
                        {ticket.status === 'OPEN' ? 'Aberto' :
                         ticket.status === 'IN_PROGRESS' ? 'Em Progresso' :
                         ticket.status === 'RESOLVED' ? 'Resolvido' : 'Fechado'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <TagIcon className="h-3 w-3 mr-2 text-gray-400" />
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getCategoryBadgeColor(ticket.category)}`}>
                          {ticket.category === 'GENERAL' ? 'Geral' :
                           ticket.category === 'TECHNICAL' ? 'Técnico' :
                           ticket.category === 'BILLING' ? 'Cobrança' :
                           ticket.category === 'LICENSE' ? 'Licença' : 'Backup'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <div className="flex items-center">
                        <CalendarIcon className="h-3 w-3 mr-1" />
                        {getTimeAgo(ticket.updatedAt)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      <div className="relative">
                        <button
                          onClick={() => setShowActions(showActions === ticket.id ? null : ticket.id)}
                          className="text-gray-400 hover:text-gray-600 p-1"
                        >
                          <MoreVerticalIcon className="h-4 w-4" />
                        </button>
                        
                        {showActions === ticket.id && (
                          <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 border">
                            <div className="py-1">
                              <Link
                                href={`/admin/tickets/${ticket.id}`}
                                className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              >
                                <EditIcon className="h-4 w-4 mr-2" />
                                Ver Detalhes
                              </Link>
                              
                              {ticket.status !== 'IN_PROGRESS' && (
                                <button
                                  onClick={() => handleStatusChange(ticket.id, 'IN_PROGRESS')}
                                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                >
                                  <ClockIcon className="h-4 w-4 mr-2" />
                                  Marcar Em Progresso
                                </button>
                              )}
                              
                              {ticket.status !== 'RESOLVED' && (
                                <button
                                  onClick={() => handleStatusChange(ticket.id, 'RESOLVED')}
                                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                >
                                  <CheckIcon className="h-4 w-4 mr-2" />
                                  Resolver
                                </button>
                              )}
                              
                              {ticket.status !== 'CLOSED' && (
                                <button
                                  onClick={() => handleStatusChange(ticket.id, 'CLOSED')}
                                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                >
                                  <XIcon className="h-4 w-4 mr-2" />
                                  Fechar
                                </button>
                              )}
                              
                              <div className="border-t border-gray-100"></div>
                              
                              {ticket.priority !== 'URGENT' && (
                                <button
                                  onClick={() => handlePriorityChange(ticket.id, 'URGENT')}
                                  className="flex items-center w-full px-4 py-2 text-sm text-danger-600 hover:bg-danger-50"
                                >
                                  <AlertTriangleIcon className="h-4 w-4 mr-2" />
                                  Marcar como Urgente
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
              
              {tickets.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <TicketIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-sm font-medium text-gray-900 mb-2">Nenhum chamado encontrado</h3>
                    <p className="text-sm text-gray-500">
                      Tente ajustar os filtros para encontrar chamados.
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