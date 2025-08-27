'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { ArrowLeftIcon, TicketIcon } from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'

async function createTicket(data: {
  title: string
  description: string
  priority: string
  category: string
}) {
  const response = await fetch('/api/tickets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!response.ok) {
    throw new Error('Failed to create ticket')
  }
  return response.json()
}

const priorities = [
  { value: 'LOW', label: 'Baixa', description: 'Questões não críticas que podem aguardar' },
  { value: 'MEDIUM', label: 'Média', description: 'Questões importantes que precisam de atenção' },
  { value: 'HIGH', label: 'Alta', description: 'Questões críticas que afetam o funcionamento' },
  { value: 'URGENT', label: 'Urgente', description: 'Questões que impedem o uso do sistema' }
]

const categories = [
  { value: 'GENERAL', label: 'Geral', description: 'Questões gerais sobre o sistema' },
  { value: 'TECHNICAL', label: 'Técnico', description: 'Problemas técnicos e bugs' },
  { value: 'BILLING', label: 'Faturamento', description: 'Questões sobre pagamentos e faturas' },
  { value: 'LICENSE', label: 'Licença', description: 'Problemas com ativação ou licenças' },
  { value: 'BACKUP', label: 'Backup', description: 'Questões sobre backups na nuvem' }
]

export default function NewTicketPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM',
    category: 'GENERAL'
  })

  const createTicketMutation = useMutation({
    mutationFn: createTicket,
    onSuccess: (ticket) => {
      toast.success('Chamado criado com sucesso!')
      router.push(`/dashboard/tickets/${ticket.id}`)
    },
    onError: (error) => {
      toast.error('Erro ao criar chamado. Tente novamente.')
      console.error('Create ticket error:', error)
    }
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createTicketMutation.mutate(formData)
  }

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Link 
          href="/dashboard/tickets"
          className="flex items-center text-gray-500 hover:text-gray-700"
        >
          <ArrowLeftIcon className="h-5 w-5 mr-1" />
          Voltar
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Novo Chamado</h1>
          <p className="text-sm text-gray-500">
            Descreva seu problema ou dúvida para que possamos ajudá-lo
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="card">
            <div className="space-y-6">
              {/* Title */}
              <div>
                <label htmlFor="title" className="label">
                  Título do Chamado *
                </label>
                <input
                  id="title"
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  className="input"
                  placeholder="Resumo do seu problema ou dúvida"
                  required
                  minLength={5}
                />
                <p className="mt-1 text-sm text-gray-500">
                  Seja específico e claro sobre o problema
                </p>
              </div>

              {/* Category */}
              <div>
                <label htmlFor="category" className="label">
                  Categoria *
                </label>
                <select
                  id="category"
                  value={formData.category}
                  onChange={(e) => handleChange('category', e.target.value)}
                  className="input"
                  required
                >
                  {categories.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-sm text-gray-500">
                  {categories.find(c => c.value === formData.category)?.description}
                </p>
              </div>

              {/* Priority */}
              <div>
                <label className="label">Prioridade *</label>
                <div className="space-y-3">
                  {priorities.map((priority) => (
                    <label key={priority.value} className="flex items-start">
                      <input
                        type="radio"
                        name="priority"
                        value={priority.value}
                        checked={formData.priority === priority.value}
                        onChange={(e) => handleChange('priority', e.target.value)}
                        className="mt-1 h-4 w-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                      />
                      <div className="ml-3">
                        <div className="text-sm font-medium text-gray-900">
                          {priority.label}
                        </div>
                        <div className="text-sm text-gray-500">
                          {priority.description}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div>
                <label htmlFor="description" className="label">
                  Descrição Detalhada *
                </label>
                <textarea
                  id="description"
                  rows={6}
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  className="input"
                  placeholder="Descreva detalhadamente seu problema, incluindo:
- O que você estava tentando fazer?
- O que aconteceu?
- Mensagens de erro (se houver)
- Passos para reproduzir o problema
- Informações do seu sistema/dispositivo"
                  required
                  minLength={10}
                />
                <p className="mt-1 text-sm text-gray-500">
                  Quanto mais detalhes você fornecer, mais rápido poderemos ajudá-lo
                </p>
              </div>
            </div>
          </div>

          {/* Tips */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex">
              <TicketIcon className="h-5 w-5 text-blue-600 mt-0.5" />
              <div className="ml-3">
                <h3 className="text-sm font-medium text-blue-800">
                  Dicas para um atendimento mais rápido
                </h3>
                <div className="mt-2 text-sm text-blue-700">
                  <ul className="list-disc list-inside space-y-1">
                    <li>Seja específico sobre o problema</li>
                    <li>Inclua capturas de tela se relevante</li>
                    <li>Mencione quando o problema começou</li>
                    <li>Informe o sistema operacional e versão do MMOSinal</li>
                    <li>Descreva se o problema é recorrente ou pontual</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3">
            <Link href="/dashboard/tickets" className="btn-secondary">
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={createTicketMutation.isPending || !formData.title.trim() || !formData.description.trim()}
              className="btn-primary"
            >
              {createTicketMutation.isPending ? 'Criando...' : 'Criar Chamado'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}