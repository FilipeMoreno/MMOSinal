import { useState, useEffect } from 'react'
import {
  MessageSquare,
  Plus,
  Clock,
  User,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Send,
  HelpCircle,
  Phone,
  Mail,
  ExternalLink
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Alert, AlertDescription } from './ui/alert'
import { Badge } from './ui/badge'
import { ScrollArea } from './ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { useToast } from '../hooks/useToast'

interface Ticket {
  id: string
  title: string
  description: string
  category: string
  priority: string
  status: string
  createdAt: string
  updatedAt: string
  messages?: TicketMessage[]
}

interface TicketMessage {
  id: string
  content: string
  isStaff: boolean
  createdAt: string
  author?: {
    name: string
    role?: string
  }
}

interface CreateTicketData {
  title: string
  description: string
  priority: string
  category: string
}

const priorities = [
  { value: 'LOW', label: 'Baixa', description: 'Questões não críticas que podem aguardar', color: 'bg-gray-100 text-gray-800' },
  { value: 'MEDIUM', label: 'Média', description: 'Questões importantes que precisam de atenção', color: 'bg-blue-100 text-blue-800' },
  { value: 'HIGH', label: 'Alta', description: 'Questões críticas que afetam o funcionamento', color: 'bg-orange-100 text-orange-800' },
  { value: 'URGENT', label: 'Urgente', description: 'Questões que impedem o uso do sistema', color: 'bg-red-100 text-red-800' }
]

const categories = [
  { value: 'GENERAL', label: 'Geral', description: 'Questões gerais sobre o sistema' },
  { value: 'TECHNICAL', label: 'Técnico', description: 'Problemas técnicos e bugs' },
  { value: 'BILLING', label: 'Faturamento', description: 'Questões sobre pagamentos e faturas' },
  { value: 'LICENSE', label: 'Licença', description: 'Problemas com ativação ou licenças' },
  { value: 'BACKUP', label: 'Backup', description: 'Questões sobre backups na nuvem' }
]

const statusTranslations: Record<string, string> = {
  'OPEN': 'Aberto',
  'IN_PROGRESS': 'Em Andamento',
  'WAITING_CUSTOMER': 'Aguardando Cliente',
  'RESOLVED': 'Resolvido',
  'CLOSED': 'Fechado'
}

const statusColors: Record<string, string> = {
  'OPEN': 'bg-green-100 text-green-800',
  'IN_PROGRESS': 'bg-yellow-100 text-yellow-800',
  'WAITING_CUSTOMER': 'bg-purple-100 text-purple-800',
  'RESOLVED': 'bg-blue-100 text-blue-800',
  'CLOSED': 'bg-gray-100 text-gray-800'
}

export function SupportManager() {
  const { toast } = useToast()
  
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [isLicensed, setIsLicensed] = useState(false)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [creating, setCreating] = useState(false)
  
  // Form state for creating tickets
  const [formData, setFormData] = useState<CreateTicketData>({
    title: '',
    description: '',
    priority: 'MEDIUM',
    category: 'GENERAL'
  })

  useEffect(() => {
    loadLicenseStatus()
    loadTickets()
  }, [])

  const loadLicenseStatus = async () => {
    if (!window.electronAPI?.license) return
    
    try {
      const status = await window.electronAPI.license.getStatus()
      setIsLicensed(status.licensed && status.status === 'active')
    } catch (error) {
      console.error('Error loading license status:', error)
      setIsLicensed(false)
    }
  }

  const loadTickets = async () => {
    if (!window.electronAPI?.license) return
    
    try {
      setLoading(true)
      
      // Check if user is licensed first
      const status = await window.electronAPI.license.getStatus()
      if (!status.licensed || status.status !== 'active') {
        setTickets([])
        return
      }

      // For now, show empty state as the integration is not fully implemented
      // This will be updated when the SaaS backend is ready
      console.log('Support tickets feature ready, but SaaS backend not configured yet')
      setTickets([])
      
    } catch (error) {
      console.error('Error loading tickets:', error)
      setTickets([])
    } finally {
      setLoading(false)
    }
  }

  const createTicket = async () => {
    if (!window.electronAPI?.license) return
    
    try {
      setCreating(true)

      // Validate form
      if (!formData.title.trim() || !formData.description.trim()) {
        toast({
          title: 'Erro',
          description: 'Título e descrição são obrigatórios',
          variant: 'destructive'
        })
        return
      }

      // Use the existing openSupportTicket method with the form data
      const ticketDetails = `${formData.title}\n\nDescrição: ${formData.description}\nPrioridade: ${getPriorityInfo(formData.priority).label}\nCategoria: ${getCategoryInfo(formData.category).label}`
      
      await window.electronAPI.license.openSupportTicket(formData.title, formData.category)

      toast({
        title: 'Suporte Acionado',
        description: 'Uma página do suporte foi aberta no seu navegador. Preencha o formulário com os detalhes do seu problema.',
        variant: 'success'
      })
      
      // Reset form and close dialog
      setFormData({
        title: '',
        description: '',
        priority: 'MEDIUM',
        category: 'GENERAL'
      })
      setShowCreateDialog(false)

    } catch (error) {
      console.error('Error creating ticket:', error)
      toast({
        title: 'Erro',
        description: 'Não foi possível abrir o suporte. Tente novamente.',
        variant: 'destructive'
      })
    } finally {
      setCreating(false)
    }
  }

  const openSupportDashboard = async () => {
    try {
      await window.electronAPI.license.openSaaSDashboard()
    } catch (error) {
      console.error('Error opening support dashboard:', error)
      toast({
        title: 'Erro',
        description: 'Não foi possível abrir o painel de suporte',
        variant: 'destructive'
      })
    }
  }

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleString('pt-BR')
  }

  const getPriorityInfo = (priority: string) => {
    return priorities.find(p => p.value === priority) || priorities[1]
  }

  const getCategoryInfo = (category: string) => {
    return categories.find(c => c.value === category) || categories[0]
  }

  if (!isLicensed) {
    return (
      <Card className="border-orange-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-orange-600" />
            Suporte Técnico
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <HelpCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">
              O suporte técnico requer uma licença ativa
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Para acessar nosso sistema de tickets e receber suporte personalizado, você precisa de uma licença válida.
            </p>
            <Button variant="outline" disabled>
              <MessageSquare className="mr-2 h-4 w-4" />
              Funcionalidade Premium
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Suporte Técnico</h2>
          <p className="text-sm text-muted-foreground">
            Gerencie seus tickets de suporte e obtenha ajuda especializada
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadTickets} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Novo Ticket
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Criar Novo Ticket</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Título *</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Resumo do seu problema ou dúvida"
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Categoria *</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {categories.map(category => (
                        <option key={category.value} value={category.value}>
                          {category.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium">Prioridade *</label>
                    <select
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                      className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {priorities.map(priority => (
                        <option key={priority.value} value={priority.value}>
                          {priority.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="text-sm font-medium">Descrição *</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Descreva detalhadamente seu problema..."
                    rows={6}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={createTicket} disabled={creating}>
                    {creating ? (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        Criando...
                      </>
                    ) : (
                      <>
                        <Plus className="mr-2 h-4 w-4" />
                        Criar Ticket
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Tickets List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Meus Tickets
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Carregando tickets...</p>
            </div>
          ) : tickets.length === 0 ? (
            <div className="text-center py-8">
              <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-2">Sistema de Tickets Integrado</p>
              <p className="text-sm text-muted-foreground mb-4">
                Crie tickets de suporte que serão gerenciados através do nosso painel SaaS. 
                Você pode acompanhar o progresso acessando o painel web.
              </p>
              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <Button onClick={() => setShowCreateDialog(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Criar Ticket
                </Button>
                <Button variant="outline" onClick={openSupportDashboard}>
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Abrir Painel Web
                </Button>
              </div>
            </div>
          ) : (
            <ScrollArea className="h-96">
              <div className="space-y-4">
                {tickets.map((ticket) => (
                  <Card key={ticket.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-medium text-lg">{ticket.title}</h3>
                            <Badge className={statusColors[ticket.status] || statusColors.OPEN}>
                              {statusTranslations[ticket.status] || ticket.status}
                            </Badge>
                            <Badge className={getPriorityInfo(ticket.priority).color}>
                              {getPriorityInfo(ticket.priority).label}
                            </Badge>
                          </div>
                          
                          <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                            {ticket.description}
                          </p>
                          
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span>#{ticket.id.slice(-8)}</span>
                            <span>{getCategoryInfo(ticket.category).label}</span>
                            <span>Criado em {formatDate(ticket.createdAt)}</span>
                            {ticket.updatedAt !== ticket.createdAt && (
                              <span>Atualizado em {formatDate(ticket.updatedAt)}</span>
                            )}
                          </div>

                          {ticket.messages && ticket.messages.length > 0 && (
                            <div className="mt-3 pt-3 border-t">
                              <div className="flex items-start space-x-2">
                                <div className={`w-2 h-2 rounded-full mt-2 ${ticket.messages[0].isStaff ? 'bg-blue-600' : 'bg-gray-400'}`}></div>
                                <div>
                                  <p className="text-sm text-gray-700 line-clamp-2">
                                    <span className="font-medium">
                                      {ticket.messages[0].isStaff ? 'Suporte' : 'Você'}:
                                    </span>
                                    {' '}{ticket.messages[0].content}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  )
}