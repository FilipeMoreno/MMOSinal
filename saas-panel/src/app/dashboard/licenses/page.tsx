'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { 
  KeyIcon, 
  PlusIcon, 
  EyeIcon, 
  ComputerDesktopIcon,
  CalendarIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon
} from 'lucide-react'
import Link from 'next/link'

// Mock data - will be replaced with API calls
const mockLicenses = [
  {
    id: '1',
    key: 'MM-PRO-2024-A1B2',
    status: 'active',
    type: 'professional',
    activations: 1,
    maxActivations: 3,
    issuedAt: '2024-01-01T00:00:00Z',
    expiresAt: '2024-12-31T23:59:59Z',
    lastUsed: '2024-01-20T10:30:00Z',
    devices: [
      {
        id: '1',
        name: 'PC-Secretaria-01',
        os: 'Windows 11',
        lastSeen: '2024-01-20T10:30:00Z',
        status: 'active'
      }
    ]
  },
  {
    id: '2',
    key: 'MM-STD-2024-C3D4',
    status: 'expired',
    type: 'standard',
    activations: 0,
    maxActivations: 1,
    issuedAt: '2023-06-01T00:00:00Z',
    expiresAt: '2024-01-15T23:59:59Z',
    devices: []
  }
]

const getStatusColor = (status: string) => {
  switch (status) {
    case 'active':
      return 'badge-success'
    case 'expired':
      return 'badge-danger'
    case 'suspended':
      return 'badge-warning'
    default:
      return 'badge-gray'
  }
}

const getStatusText = (status: string) => {
  switch (status) {
    case 'active':
      return 'Ativa'
    case 'expired':
      return 'Expirada'
    case 'suspended':
      return 'Suspensa'
    default:
      return 'Desconhecido'
  }
}

const getTypeText = (type: string) => {
  switch (type) {
    case 'professional':
      return 'Profissional'
    case 'standard':
      return 'Padrão'
    case 'enterprise':
      return 'Empresarial'
    default:
      return 'Básico'
  }
}

export default function LicensesPage() {
  const [selectedLicense, setSelectedLicense] = useState<string | null>(null)

  const { data: licenses, isLoading } = useQuery({
    queryKey: ['licenses'],
    queryFn: async () => {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      return mockLicenses
    }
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
          <h1 className="text-2xl font-bold text-gray-900">Minhas Licenças</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gerencie suas licenças do MMOSinal
          </p>
        </div>
        <Link href="/dashboard/licenses/activate" className="btn-primary">
          <PlusIcon className="h-4 w-4 mr-2" />
          Ativar Nova Licença
        </Link>
      </div>

      {/* Licenses list */}
      <div className="space-y-4">
        {licenses?.map((license) => (
          <div key={license.id} className="card">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-4">
                  <div className="flex-shrink-0">
                    <div className="h-10 w-10 bg-primary-100 rounded-lg flex items-center justify-center">
                      <KeyIcon className="h-6 w-6 text-primary-600" />
                    </div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3">
                      <h3 className="text-lg font-medium text-gray-900 truncate">
                        {license.key}
                      </h3>
                      <span className={getStatusColor(license.status)}>
                        {getStatusText(license.status)}
                      </span>
                      <span className="badge-primary">
                        {getTypeText(license.type)}
                      </span>
                    </div>
                    
                    <div className="mt-1 flex items-center space-x-6 text-sm text-gray-500">
                      <div className="flex items-center">
                        <ComputerDesktopIcon className="h-4 w-4 mr-1" />
                        {license.activations}/{license.maxActivations} ativações
                      </div>
                      <div className="flex items-center">
                        <CalendarIcon className="h-4 w-4 mr-1" />
                        Expira em {new Date(license.expiresAt).toLocaleDateString('pt-BR')}
                      </div>
                      {license.lastUsed && (
                        <div className="flex items-center">
                          <ShieldCheckIcon className="h-4 w-4 mr-1" />
                          Último uso: {new Date(license.lastUsed).toLocaleDateString('pt-BR')}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Warning for expired licenses */}
                {license.status === 'expired' && (
                  <div className="mt-3 flex items-center p-3 bg-danger-50 rounded-md">
                    <ExclamationTriangleIcon className="h-5 w-5 text-danger-600 mr-2" />
                    <span className="text-sm text-danger-700">
                      Esta licença expirou. Renove sua assinatura para continuar usando o MMOSinal.
                    </span>
                  </div>
                )}

                {/* Device list */}
                {license.devices.length > 0 && (
                  <div className="mt-4 border-t pt-4">
                    <h4 className="text-sm font-medium text-gray-900 mb-2">
                      Dispositivos Ativados
                    </h4>
                    <div className="space-y-2">
                      {license.devices.map((device) => (
                        <div key={device.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {device.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {device.os} • Última conexão: {new Date(device.lastSeen).toLocaleDateString('pt-BR')}
                            </p>
                          </div>
                          <span className="badge-success">Ativo</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex-shrink-0 ml-4">
                <button
                  onClick={() => setSelectedLicense(selectedLicense === license.id ? null : license.id)}
                  className="btn-secondary btn-sm"
                >
                  <EyeIcon className="h-4 w-4 mr-1" />
                  Detalhes
                </button>
              </div>
            </div>

            {/* Expanded details */}
            {selectedLicense === license.id && (
              <div className="mt-4 pt-4 border-t space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">Data de Emissão:</span>
                    <p className="text-gray-900">{new Date(license.issuedAt).toLocaleDateString('pt-BR')}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Data de Expiração:</span>
                    <p className="text-gray-900">{new Date(license.expiresAt).toLocaleDateString('pt-BR')}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Tipo de Licença:</span>
                    <p className="text-gray-900">{getTypeText(license.type)}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Máximo de Ativações:</span>
                    <p className="text-gray-900">{license.maxActivations}</p>
                  </div>
                </div>
                
                <div className="flex space-x-3">
                  <button className="btn-secondary btn-sm">
                    Baixar Licença
                  </button>
                  {license.status === 'active' && license.activations < license.maxActivations && (
                    <button className="btn-primary btn-sm">
                      Nova Ativação
                    </button>
                  )}
                  {license.status === 'expired' && (
                    <Link href="/dashboard/billing" className="btn-primary btn-sm">
                      Renovar Licença
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Empty state */}
      {(!licenses || licenses.length === 0) && (
        <div className="text-center py-12">
          <KeyIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">Nenhuma licença encontrada</h3>
          <p className="mt-1 text-sm text-gray-500">
            Você ainda não possui licenças ativas. Ative sua primeira licença para começar.
          </p>
          <div className="mt-6">
            <Link href="/dashboard/licenses/activate" className="btn-primary">
              <PlusIcon className="h-4 w-4 mr-2" />
              Ativar Licença
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}