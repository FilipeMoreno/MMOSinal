'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  ArrowLeft, 
  User, 
  Calendar, 
  Clock, 
  AlertTriangle, 
  Check, 
  X, 
  MessageSquare, 
  Send,
  Tag,
  Activity,
  Edit
} from 'lucide-react'
import Link from 'next/link'
import { useConfirmationDialog } from '@/components/ui/confirmation-dialog'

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
  messages: Array<{
    id: string
    content: string
    isStaff: boolean
    createdAt: string
  }>
  _count: {
    messages: number
  }
}

interface NewMessage {
  content: string
}

const fetchTicket = async (id: string): Promise<Ticket> => {
  const response = await fetch(`/api/admin/tickets/${id}`)
  if (!response.ok) {
    throw new Error('Failed to fetch ticket')
  }
  return response.json()
}

const updateTicketStatus = async (id: string, status: string) => {
  const response = await fetch(`/api/admin/tickets/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  })
  
  if (!response.ok) {
    throw new Error('Failed to update ticket status')
  }
  
  return response.json()
}

const updateTicketPriority = async (id: string, priority: string) => {
  const response = await fetch(`/api/admin/tickets/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ priority })
  })
  
  if (!response.ok) {
    throw new Error('Failed to update ticket priority')
  }
  
  return response.json()
}

const addMessage = async (ticketId: string, message: NewMessage) => {
  const response = await fetch(`/api/admin/tickets/${ticketId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(message)
  })
  
  if (!response.ok) {
    throw new Error('Failed to add message')
  }
  
  return response.json()
}

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'URGENT':
      return 'bg-red-100 text-red-800 border-red-200'
    case 'HIGH':
      return 'bg-orange-100 text-orange-800 border-orange-200'
    case 'MEDIUM':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200'
    case 'LOW':
      return 'bg-gray-100 text-gray-800 border-gray-200'
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200'
  }
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'OPEN':
      return 'bg-red-100 text-red-800 border-red-200'
    case 'IN_PROGRESS':
      return 'bg-blue-100 text-blue-800 border-blue-200'
    case 'RESOLVED':
      return 'bg-green-100 text-green-800 border-green-200'
    case 'CLOSED':
      return 'bg-gray-100 text-gray-800 border-gray-200'
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200'
  }
}

const getCategoryColor = (category: string) => {
  switch (category) {
    case 'TECHNICAL':
      return 'bg-blue-100 text-blue-800'
    case 'BILLING':
      return 'bg-green-100 text-green-800'
    case 'LICENSE':
      return 'bg-purple-100 text-purple-800'
    case 'BACKUP':
      return 'bg-indigo-100 text-indigo-800'
    default:
      return 'bg-gray-100 text-gray-800'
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
  
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export default function TicketDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const queryClient = useQueryClient()
  const ticketId = params.id as string
  const [newMessage, setNewMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { confirm, Dialog } = useConfirmationDialog()

  const { data: ticket, isLoading, error } = useQuery({
    queryKey: ['admin-ticket', ticketId],
    queryFn: () => fetchTicket(ticketId),
    refetchInterval: 10000 // Refresh every 10 seconds for new messages
  })

  const statusMutation = useMutation({
    mutationFn: ({ status }: { status: string }) => updateTicketStatus(ticketId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ticket', ticketId] })
      queryClient.invalidateQueries({ queryKey: ['admin-tickets'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    }
  })

  const priorityMutation = useMutation({
    mutationFn: ({ priority }: { priority: string }) => updateTicketPriority(ticketId, priority),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ticket', ticketId] })
      queryClient.invalidateQueries({ queryKey: ['admin-tickets'] })
    }
  })

  const messageMutation = useMutation({
    mutationFn: (message: NewMessage) => addMessage(ticketId, message),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ticket', ticketId] })
      setNewMessage('')
      setIsSubmitting(false)
    },
    onError: () => {
      setIsSubmitting(false)
    }
  })

  const handleStatusChange = (newStatus: string) => {
    const statusNames = {
      'OPEN': 'Aberto',
      'IN_PROGRESS': 'Em Progresso',
      'RESOLVED': 'Resolvido',
      'CLOSED': 'Fechado'
    }

    confirm({
      title: 'Alterar Status do Chamado',
      description: `Tem certeza que deseja alterar o status deste chamado para "${statusNames[newStatus as keyof typeof statusNames]}"?`,
      confirmText: 'Alterar',
      onConfirm: () => statusMutation.mutate({ status: newStatus })
    })
  }

  const handlePriorityChange = (newPriority: string) => {
    const priorityNames = {
      'LOW': 'Baixa',
      'MEDIUM': 'Média', 
      'HIGH': 'Alta',
      'URGENT': 'Urgente'
    }

    confirm({
      title: 'Alterar Prioridade do Chamado',
      description: `Tem certeza que deseja alterar a prioridade deste chamado para "${priorityNames[newPriority as keyof typeof priorityNames]}"?`,
      confirmText: 'Alterar',
      onConfirm: () => priorityMutation.mutate({ priority: newPriority })
    })
  }

  const handleSubmitMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || isSubmitting) return

    setIsSubmitting(true)
    messageMutation.mutate({ content: newMessage.trim() })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (error || !ticket) {
    return (
      <div className="text-center py-12">
        <div className="text-danger-600 mb-4">Erro ao carregar chamado</div>
        <Link href="/admin/tickets" className="btn-primary">
          Voltar para chamados
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/admin/tickets"
          className="p-2 hover:bg-gray-100 rounded-md transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-gray-900">
              #{ticket.id.slice(-8)}
            </h1>
            <span className={`px-3 py-1 text-sm font-medium rounded-full border ${getStatusColor(ticket.status)}`}>
              {ticket.status === 'OPEN' ? 'Aberto' :
               ticket.status === 'IN_PROGRESS' ? 'Em Progresso' :
               ticket.status === 'RESOLVED' ? 'Resolvido' : 'Fechado'}
            </span>
            <span className={`px-3 py-1 text-sm font-medium rounded-full border ${getPriorityColor(ticket.priority)}`}>
              {ticket.priority === 'URGENT' ? 'Urgente' :
               ticket.priority === 'HIGH' ? 'Alta' :
               ticket.priority === 'MEDIUM' ? 'Média' : 'Baixa'}
            </span>
          </div>
          <h2 className="text-xl text-gray-700 mt-2">
            {ticket.title}
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-3 space-y-6">
          {/* Ticket Description */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Descrição</h3>
            <div className="prose max-w-none">
              <p className="text-gray-700 whitespace-pre-wrap">{ticket.description}</p>
            </div>
          </div>

          {/* Messages */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
              <MessageSquare className="h-5 w-5 mr-2" />
              Conversas ({ticket.messages.length})
            </h3>
            
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {ticket.messages.map((message, index) => (
                <div 
                  key={message.id}
                  className={`flex ${message.isStaff ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-xs lg:max-w-md px-4 py-3 rounded-lg ${
                    message.isStaff 
                      ? 'bg-primary-600 text-white' 
                      : 'bg-gray-100 text-gray-900'
                  }`}>
                    <div className="text-sm">
                      {message.content}
                    </div>
                    <div className={`text-xs mt-2 ${
                      message.isStaff ? 'text-primary-100' : 'text-gray-500'
                    }`}>
                      {message.isStaff ? 'Equipe' : ticket.user.name || 'Usuário'} • {getTimeAgo(message.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
              
              {ticket.messages.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Nenhuma mensagem ainda</p>
                </div>
              )}
            </div>

            {/* Add Message Form */}
            {ticket.status !== 'CLOSED' && (
              <form onSubmit={handleSubmitMessage} className="mt-6 border-t border-gray-200 pt-4">
                <div className="flex gap-3">
                  <div className="flex-1">
                    <textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Digite sua resposta..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500 resize-none"
                      rows={3}
                      disabled={isSubmitting}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!newMessage.trim() || isSubmitting}
                    className="self-end px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Ações</h3>
            <div className="space-y-3">
              {ticket.status !== 'IN_PROGRESS' && (
                <button
                  onClick={() => handleStatusChange('IN_PROGRESS')}
                  className="w-full btn-primary btn-sm flex items-center justify-center"
                  disabled={statusMutation.isPending}
                >
                  <Clock className="h-4 w-4 mr-2" />
                  Marcar em Progresso
                </button>
              )}
              
              {ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED' && (
                <button
                  onClick={() => handleStatusChange('RESOLVED')}
                  className="w-full btn-success btn-sm flex items-center justify-center"
                  disabled={statusMutation.isPending}
                >
                  <Check className="h-4 w-4 mr-2" />
                  Resolver
                </button>
              )}
              
              {ticket.status !== 'CLOSED' && (
                <button
                  onClick={() => handleStatusChange('CLOSED')}
                  className="w-full btn-secondary btn-sm flex items-center justify-center"
                  disabled={statusMutation.isPending}
                >
                  <X className="h-4 w-4 mr-2" />
                  Fechar
                </button>
              )}

              <div className="border-t pt-3">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Alterar Prioridade
                </label>
                <div className="space-y-2">
                  {ticket.priority !== 'LOW' && (
                    <button
                      onClick={() => handlePriorityChange('LOW')}
                      className="w-full btn-secondary btn-sm flex items-center justify-center"
                      disabled={priorityMutation.isPending}
                    >
                      <Clock className="h-4 w-4 mr-2" />
                      Baixa
                    </button>
                  )}
                  {ticket.priority !== 'MEDIUM' && (
                    <button
                      onClick={() => handlePriorityChange('MEDIUM')}
                      className="w-full btn-warning btn-sm flex items-center justify-center"
                      disabled={priorityMutation.isPending}
                    >
                      <Clock className="h-4 w-4 mr-2" />
                      Média
                    </button>
                  )}
                  {ticket.priority !== 'HIGH' && (
                    <button
                      onClick={() => handlePriorityChange('HIGH')}
                      className="w-full btn-warning btn-sm flex items-center justify-center"
                      disabled={priorityMutation.isPending}
                    >
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      Alta
                    </button>
                  )}
                  {ticket.priority !== 'URGENT' && (
                    <button
                      onClick={() => handlePriorityChange('URGENT')}
                      className="w-full btn-danger btn-sm flex items-center justify-center"
                      disabled={priorityMutation.isPending}
                    >
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      Urgente
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* User Information */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Informações do Usuário</h3>
            <div className="space-y-4">
              <div className="flex items-center">
                <div className="flex-shrink-0 h-10 w-10">
                  <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                    <User className="h-5 w-5 text-primary-600" />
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
              
              <div className="space-y-2">
                <Link
                  href={`/admin/users?search=${ticket.user.email}`}
                  className="text-sm text-primary-600 hover:text-primary-700 block"
                >
                  Ver perfil do usuário
                </Link>
                <Link
                  href={`/admin/licenses?search=${ticket.user.email}`}
                  className="text-sm text-primary-600 hover:text-primary-700 block"
                >
                  Ver licenças do usuário
                </Link>
                <Link
                  href={`/admin/tickets?search=${ticket.user.email}`}
                  className="text-sm text-primary-600 hover:text-primary-700 block"
                >
                  Outros chamados
                </Link>
              </div>
            </div>
          </div>

          {/* Ticket Details */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Detalhes</h3>
            <div className="space-y-4">
              <div>
                <dt className="text-sm font-medium text-gray-500 flex items-center">
                  <Tag className="h-3 w-3 mr-1" />
                  Categoria
                </dt>
                <dd className="mt-1">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getCategoryColor(ticket.category)}`}>
                    {ticket.category === 'GENERAL' ? 'Geral' :
                     ticket.category === 'TECHNICAL' ? 'Técnico' :
                     ticket.category === 'BILLING' ? 'Cobrança' :
                     ticket.category === 'LICENSE' ? 'Licença' : 'Backup'}
                  </span>
                </dd>
              </div>
              
              <div>
                <dt className="text-sm font-medium text-gray-500 flex items-center">
                  <Calendar className="h-3 w-3 mr-1" />
                  Criado em
                </dt>
                <dd className="text-sm text-gray-900 mt-1">
                  {new Date(ticket.createdAt).toLocaleDateString('pt-BR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </dd>
              </div>
              
              <div>
                <dt className="text-sm font-medium text-gray-500 flex items-center">
                  <Activity className="h-3 w-3 mr-1" />
                  Última atualização
                </dt>
                <dd className="text-sm text-gray-900 mt-1">
                  {getTimeAgo(ticket.updatedAt)}
                </dd>
              </div>

              {ticket.closedAt && (
                <div>
                  <dt className="text-sm font-medium text-gray-500 flex items-center">
                    <X className="h-3 w-3 mr-1" />
                    Fechado em
                  </dt>
                  <dd className="text-sm text-gray-900 mt-1">
                    {new Date(ticket.closedAt).toLocaleDateString('pt-BR', {
                      year: 'numeric',
                      month: 'long', 
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </dd>
                </div>
              )}
              
              <div>
                <dt className="text-sm font-medium text-gray-500">ID do Chamado</dt>
                <dd className="text-sm text-gray-900 font-mono break-all mt-1">
                  {ticket.id}
                </dd>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog />
    </div>
  )
}