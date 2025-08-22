'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { 
  TicketIcon,
  PlusIcon,
  MessageSquareIcon,
  ClockIcon,
  UserIcon,
  PaperclipIcon,
  FilterIcon,
  SearchIcon
} from 'lucide-react'
import Link from 'next/link'
import { formatDistance } from 'date-fns'
import { ptBR } from 'date-fns/locale'

// Mock data for user tickets
const mockTickets = [
  {
    id: '1',
    ticketNumber: 'MMO-2024-001',
    subject: 'Problema com ativação de licença',
    description: 'Não consigo ativar minha licença no novo computador. Aparece erro de "máximo de ativações atingido".',
    category: 'license',
    priority: 'medium',
    status: 'open',
    assignedTo: {
      id: '1',
      name: 'Ana Silva',
      role: 'Suporte Técnico'
    },
    createdAt: '2024-01-19T14:30:00Z',
    updatedAt: '2024-01-20T09:15:00Z',
    messagesCount: 3,
    attachments: ['screenshot-erro.png'],
    lastMessage: {
      content: 'Verificamos sua conta e aumentamos o limite de ativações. Tente novamente.',
      isFromSupport: true,
      createdAt: '2024-01-20T09:15:00Z'
    }
  },
  {
    id: '2',
    ticketNumber: 'MMO-2024-002',
    subject: 'Solicitação de nova funcionalidade',
    description: 'Gostaria de sugerir a implementação de um modo escuro no MMOSinal.',
    category: 'feature_request',
    priority: 'low',
    status: 'in_progress',
    assignedTo: {
      id: '2',
      name: 'Carlos Santos',
      role: 'Desenvolvimento'
    },
    createdAt: '2024-01-15T10:20:00Z',
    updatedAt: '2024-01-18T16:45:00Z',
    messagesCount: 5,
    attachments: [],
    lastMessage: {
      content: 'Sua sugestão foi encaminhada para nossa equipe de desenvolvimento. Avaliaremos para versões futuras.',
      isFromSupport: true,
      createdAt: '2024-01-18T16:45:00Z'
    }
  },
  {
    id: '3',
    ticketNumber: 'MMO-2024-003',
    subject: 'Erro no backup automático',
    description: 'O backup automático falhou nos últimos 3 dias. Não consigo identificar o problema.',
    category: 'technical',
    priority: 'high',
    status: 'resolved',
    assignedTo: {
      id: '1',
      name: 'Ana Silva',
      role: 'Suporte Técnico'
    },
    createdAt: '2024-01-10T08:15:00Z',
    updatedAt: '2024-01-12T14:30:00Z',
    resolvedAt: '2024-01-12T14:30:00Z',
    messagesCount: 7,
    attachments: ['logs-backup.txt'],
    lastMessage: {
      content: 'Problema resolvido! Era um conflito com antivírus. Configuramos exceção.',
      isFromSupport: true,
      createdAt: '2024-01-12T14:30:00Z'
    }
  }
]

const getStatusColor = (status: string) => {
  switch (status) {
    case 'open':
      return 'badge-primary'
    case 'in_progress':
      return 'badge-warning'
    case 'waiting_customer':
      return 'badge-secondary'
    case 'resolved':
      return 'badge-success'
    case 'closed':
      return 'badge-gray'
    default:
      return 'badge-gray'
  }
}

const getStatusText = (status: string) => {
  switch (status) {
    case 'open':
      return 'Aberto'
    case 'in_progress':
      return 'Em Andamento'
    case 'waiting_customer':
      return 'Aguardando Cliente'
    case 'resolved':
      return 'Resolvido'
    case 'closed':
      return 'Fechado'
    default:
      return 'Desconhecido'
  }
}

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'urgent':
      return 'text-danger-600 bg-danger-100'
    case 'high':
      return 'text-warning-600 bg-warning-100'
    case 'medium':
      return 'text-primary-600 bg-primary-100'
    case 'low':
      return 'text-gray-600 bg-gray-100'
    default:
      return 'text-gray-600 bg-gray-100'
  }
}

const getPriorityText = (priority: string) => {
  switch (priority) {
    case 'urgent':
      return 'Urgente'
    case 'high':
      return 'Alta'
    case 'medium':
      return 'Média'
    case 'low':
      return 'Baixa'
    default:
      return 'Normal'
  }
}

const getCategoryText = (category: string) => {
  switch (category) {
    case 'general':
      return 'Geral'
    case 'technical':
      return 'Técnico'
    case 'billing':
      return 'Financeiro'
    case 'license':
      return 'Licença'
    case 'feature_request':
      return 'Nova Funcionalidade'
    case 'bug_report':
      return 'Relatar Bug'
    default:
      return 'Geral'
  }
}

export default function TicketsPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterPriority, setFilterPriority] = useState('all')

  const { data: tickets, isLoading } = useQuery({
    queryKey: ['tickets'],
    queryFn: async () => {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      return mockTickets
    }
  })

  // Filter tickets based on search and filters
  const filteredTickets = tickets?.filter(ticket => {
    const matchesSearch = searchTerm === '' || 
      ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.ticketNumber.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = filterStatus === 'all' || ticket.status === filterStatus
    const matchesPriority = filterPriority === 'all' || ticket.priority === filterPriority
    
    return matchesSearch && matchesStatus && matchesPriority
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Meus Chamados</h1>
          <p className="mt-1 text-sm text-gray-500">
            Acompanhe seus chamados de suporte
          </p>
        </div>
        <Link href="/dashboard/tickets/new" className="btn-primary">
          <PlusIcon className="h-4 w-4 mr-2" />
          Abrir Chamado
        </Link>
      </div>

      {/* Filters and search */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="relative">
            <SearchIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar chamados..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>

          {/* Status filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input"
          >
            <option value="all">Todos os status</option>
            <option value="open">Aberto</option>
            <option value="in_progress">Em Andamento</option>
            <option value="waiting_customer">Aguardando Cliente</option>
            <option value="resolved">Resolvido</option>
            <option value="closed">Fechado</option>
          </select>

          {/* Priority filter */}
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="input"
          >
            <option value="all">Todas as prioridades</option>
            <option value="urgent">Urgente</option>
            <option value="high">Alta</option>
            <option value="medium">Média</option>
            <option value="low">Baixa</option>
          </select>

          {/* Results count */}
          <div className="flex items-center text-sm text-gray-500">
            {filteredTickets?.length || 0} de {tickets?.length || 0} chamados
          </div>
        </div>
      </div>

      {/* Tickets list */}
      <div className="space-y-4">
        {filteredTickets?.map((ticket) => (
          <Link key={ticket.id} href={`/dashboard/tickets/${ticket.id}`} className="block">
            <div className="card hover:shadow-md transition-shadow">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className="h-10 w-10 bg-primary-100 rounded-lg flex items-center justify-center">
                    <TicketIcon className="h-6 w-6 text-primary-600" />
                  </div>
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-medium text-gray-900 truncate">
                      {ticket.subject}
                    </h3>
                    <span className="text-sm text-gray-500 font-mono">
                      #{ticket.ticketNumber}
                    </span>
                    <span className={getStatusColor(ticket.status)}>
                      {getStatusText(ticket.status)}
                    </span>
                    <span className={`badge ${getPriorityColor(ticket.priority)}`}>
                      {getPriorityText(ticket.priority)}
                    </span>
                  </div>
                  
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {ticket.description}
                  </p>
                  
                  <div className="flex items-center space-x-6 text-sm text-gray-500">
                    <div className="flex items-center">
                      <UserIcon className="h-4 w-4 mr-1" />
                      {ticket.assignedTo?.name || 'Não atribuído'}
                    </div>
                    <div className="flex items-center">
                      <MessageSquareIcon className="h-4 w-4 mr-1" />
                      {ticket.messagesCount} mensagens
                    </div>
                    <div className="flex items-center">
                      <ClockIcon className="h-4 w-4 mr-1" />
                      {formatDistance(new Date(ticket.updatedAt), new Date(), { addSuffix: true, locale: ptBR })}
                    </div>
                    <div className="flex items-center">
                      <span className="text-xs px-2 py-1 bg-gray-100 rounded">
                        {getCategoryText(ticket.category)}
                      </span>
                    </div>
                    {ticket.attachments.length > 0 && (
                      <div className="flex items-center">
                        <PaperclipIcon className="h-4 w-4 mr-1" />
                        {ticket.attachments.length} anexos
                      </div>
                    )}
                  </div>
                  
                  {ticket.lastMessage && (
                    <div className="mt-3 pt-3 border-t">
                      <div className="flex items-start space-x-2">
                        <div className={`w-2 h-2 rounded-full mt-2 ${ticket.lastMessage.isFromSupport ? 'bg-primary-600' : 'bg-gray-400'}`}></div>
                        <div className="flex-1">
                          <p className="text-sm text-gray-700 line-clamp-1">
                            <span className="font-medium">
                              {ticket.lastMessage.isFromSupport ? ticket.assignedTo?.name : 'Você'}:
                            </span>
                            {' '}{ticket.lastMessage.content}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Empty state */}
      {(!filteredTickets || filteredTickets.length === 0) && (
        <div className="text-center py-12">
          <TicketIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            {searchTerm || filterStatus !== 'all' || filterPriority !== 'all' 
              ? 'Nenhum chamado encontrado' 
              : 'Nenhum chamado'
            }
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchTerm || filterStatus !== 'all' || filterPriority !== 'all'
              ? 'Tente ajustar os filtros para encontrar o que procura.'
              : 'Você ainda não possui chamados de suporte. Abra um chamado se precisar de ajuda.'
            }
          </p>
          <div className="mt-6">
            <Link href="/dashboard/tickets/new" className="btn-primary">
              <PlusIcon className="h-4 w-4 mr-2" />
              Abrir Primeiro Chamado
            </Link>
          </div>
        </div>
      )}

      {/* Quick help */}
      <div className="card bg-blue-50 border-blue-200">
        <div className="flex items-start space-x-3">
          <MessageSquareIcon className="h-5 w-5 text-blue-600 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-blue-900">Precisa de ajuda?</h4>
            <p className="text-sm text-blue-700 mt-1">
              Nossa equipe de suporte está disponível de segunda a sexta, das 8h às 18h. 
              Tempo médio de resposta: 2-4 horas para chamados normais, 30 minutos para urgentes.
            </p>
            <div className="mt-3">
              <Link href="/dashboard/tickets/new" className="text-sm font-medium text-blue-600 hover:text-blue-500">
                Abrir novo chamado →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}