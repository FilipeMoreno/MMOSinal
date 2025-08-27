'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  ArrowLeftIcon, 
  SendIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  AlertTriangleIcon
} from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'

async function fetchTicket(id: string) {
  const response = await fetch(`/api/tickets/${id}`)
  if (!response.ok) {
    throw new Error('Failed to fetch ticket')
  }
  return response.json()
}

async function addMessage(ticketId: string, content: string) {
  const response = await fetch(`/api/tickets/${ticketId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content })
  })
  if (!response.ok) {
    throw new Error('Failed to add message')
  }
  return response.json()
}

async function updateTicketStatus(ticketId: string, status: string) {
  const response = await fetch(`/api/tickets/${ticketId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  })
  if (!response.ok) {
    throw new Error('Failed to update ticket')
  }
  return response.json()
}

const statusConfig = {
  OPEN: { label: 'Aberto', color: 'badge-warning', icon: AlertTriangleIcon },
  IN_PROGRESS: { label: 'Em Progresso', color: 'badge-primary', icon: ClockIcon },
  RESOLVED: { label: 'Resolvido', color: 'badge-success', icon: CheckCircleIcon },
  CLOSED: { label: 'Fechado', color: 'badge-secondary', icon: XCircleIcon }
}

const priorityConfig = {
  LOW: { label: 'Baixa', color: 'text-green-600' },
  MEDIUM: { label: 'Média', color: 'text-yellow-600' },
  HIGH: { label: 'Alta', color: 'text-orange-600' },
  URGENT: { label: 'Urgente', color: 'text-red-600' }
}

const categoryConfig = {
  GENERAL: 'Geral',
  TECHNICAL: 'Técnico',
  BILLING: 'Faturamento',
  LICENSE: 'Licença',
  BACKUP: 'Backup'
}

export default function TicketDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const queryClient = useQueryClient()
  const [newMessage, setNewMessage] = useState('')

  const { data: ticket, isLoading, error } = useQuery({
    queryKey: ['ticket', params.id],
    queryFn: () => fetchTicket(params.id as string)
  })

  const addMessageMutation = useMutation({
    mutationFn: (content: string) => addMessage(params.id as string, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket', params.id] })
      setNewMessage('')
      toast.success('Mensagem enviada com sucesso!')
    },
    onError: () => {
      toast.error('Erro ao enviar mensagem')
    }
  })

  const updateStatusMutation = useMutation({
    mutationFn: (status: string) => updateTicketStatus(params.id as string, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket', params.id] })
      toast.success('Status atualizado com sucesso!')
    },
    onError: () => {
      toast.error('Erro ao atualizar status')
    }
  })

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim()) return
    addMessageMutation.mutate(newMessage)
  }

  const handleCloseTicket = () => {
    if (confirm('Tem certeza que deseja fechar este chamado?')) {
      updateStatusMutation.mutate('CLOSED')
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    )
  }

  if (error || !ticket) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900">Chamado não encontrado</h3>
        <p className="mt-2 text-sm text-gray-500">
          O chamado que você está procurando não existe ou foi removido.
        </p>
        <Link href="/dashboard/tickets" className="mt-4 btn-primary">
          Voltar aos Chamados
        </Link>
      </div>
    )
  }

  const status = statusConfig[ticket.status as keyof typeof statusConfig]
  const priority = priorityConfig[ticket.priority as keyof typeof priorityConfig]
  const category = categoryConfig[ticket.category as keyof typeof categoryConfig]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link 
            href="/dashboard/tickets"
            className="flex items-center text-gray-500 hover:text-gray-700"
          >
            <ArrowLeftIcon className="h-5 w-5 mr-1" />
            Voltar
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{ticket.title}</h1>
            <div className="mt-1 flex items-center space-x-4 text-sm text-gray-500">
              <span>#{ticket.id.slice(-8)}</span>
              <span>•</span>
              <span className={priority.color}>Prioridade {priority.label}</span>
              <span>•</span>
              <span>{category}</span>
              <span>•</span>
              <span>{new Date(ticket.createdAt).toLocaleDateString('pt-BR')}</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <span className={`${status.color} flex items-center`}>
            <status.icon className="h-4 w-4 mr-1" />
            {status.label}
          </span>
          
          {ticket.status !== 'CLOSED' && (
            <button
              onClick={handleCloseTicket}
              disabled={updateStatusMutation.isPending}
              className="btn-secondary btn-sm"
            >
              Fechar Chamado
            </button>
          )}
        </div>
      </div>

      {/* Ticket content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Messages */}
        <div className="lg:col-span-2 space-y-6">
          {/* Initial description */}
          <div className="card">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center">
                  <span className="text-sm font-medium text-primary-600">
                    {ticket.user.name?.charAt(0) || 'U'}
                  </span>
                </div>
              </div>
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <h3 className="text-sm font-medium text-gray-900">{ticket.user.name}</h3>
                  <span className="text-xs text-gray-500">
                    {new Date(ticket.createdAt).toLocaleString('pt-BR')}
                  </span>
                </div>
                <div className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">
                  {ticket.description}
                </div>
              </div>
            </div>
          </div>

          {/* Messages */}
          {ticket.messages.map((message: any) => (
            <div key={message.id} className="card">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                    message.isStaff ? 'bg-green-100' : 'bg-primary-100'
                  }`}>
                    <span className={`text-sm font-medium ${
                      message.isStaff ? 'text-green-600' : 'text-primary-600'
                    }`}>
                      {message.isStaff ? 'S' : ticket.user.name?.charAt(0) || 'U'}
                    </span>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h3 className="text-sm font-medium text-gray-900">
                      {message.isStaff ? 'Suporte MMOSinal' : ticket.user.name}
                    </h3>
                    <span className="text-xs text-gray-500">
                      {new Date(message.createdAt).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <div className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">
                    {message.content}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Add message form */}
          {ticket.status !== 'CLOSED' && (
            <div className="card">
              <form onSubmit={handleSendMessage}>
                <div className="space-y-4">
                  <div>
                    <label htmlFor="message" className="label">
                      Adicionar resposta
                    </label>
                    <textarea
                      id="message"
                      rows={4}
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      className="input"
                      placeholder="Digite sua mensagem..."
                      required
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={addMessageMutation.isPending || !newMessage.trim()}
                      className="btn-primary flex items-center"
                    >
                      <SendIcon className="h-4 w-4 mr-2" />
                      {addMessageMutation.isPending ? 'Enviando...' : 'Enviar'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Ticket info */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Informações do Chamado</h3>
            <dl className="space-y-3">
              <div>
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="mt-1">
                  <span className={status.color}>{status.label}</span>
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Prioridade</dt>
                <dd className={`mt-1 text-sm ${priority.color}`}>
                  {priority.label}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Categoria</dt>
                <dd className="mt-1 text-sm text-gray-900">{category}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Criado em</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {new Date(ticket.createdAt).toLocaleString('pt-BR')}
                </dd>
              </div>
              {ticket.updatedAt !== ticket.createdAt && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">Atualizado em</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {new Date(ticket.updatedAt).toLocaleString('pt-BR')}
                  </dd>
                </div>
              )}
              {ticket.closedAt && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">Fechado em</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {new Date(ticket.closedAt).toLocaleString('pt-BR')}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* User info */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Informações do Usuário</h3>
            <dl className="space-y-3">
              <div>
                <dt className="text-sm font-medium text-gray-500">Nome</dt>
                <dd className="mt-1 text-sm text-gray-900">{ticket.user.name}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Email</dt>
                <dd className="mt-1 text-sm text-gray-900">{ticket.user.email}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  )
}