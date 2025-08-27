'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  KeyIcon, 
  PlusIcon, 
  EyeIcon, 
  MonitorIcon,
  CalendarIcon,
  ShieldCheckIcon,
  AlertTriangleIcon,
  TrashIcon,
  LoaderIcon
} from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'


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
    case 'basic':
      return 'Básico'
    case 'premium':
      return 'Premium'
    case 'enterprise':
      return 'Empresarial'
    default:
      return 'Básico'
  }
}

async function deactivateDevice(activationId: string) {
  const response = await fetch('/api/licenses/deactivate', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ activationId })
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to deactivate device')
  }
  return response.json()
}

export default function LicensesPage() {
  const [selectedLicense, setSelectedLicense] = useState<string | null>(null)
  const [confirmDeactivation, setConfirmDeactivation] = useState<{
    show: boolean
    deviceId: string
    deviceName: string
    activationId: string
  }>({
    show: false,
    deviceId: '',
    deviceName: '',
    activationId: ''
  })
  
  const queryClient = useQueryClient()

  const deactivateMutation = useMutation({
    mutationFn: deactivateDevice,
    onSuccess: (data) => {
      toast.success(`Dispositivo "${data.deviceName}" foi desativado com sucesso!`)
      queryClient.invalidateQueries({ queryKey: ['licenses'] })
      setConfirmDeactivation({ show: false, deviceId: '', deviceName: '', activationId: '' })
    },
    onError: (error: any) => {
      toast.error(error.message)
    }
  })

  const handleDeactivateClick = (device: any) => {
    setConfirmDeactivation({
      show: true,
      deviceId: device.deviceId,
      deviceName: device.name,
      activationId: device.id
    })
  }

  const confirmDeactivationAction = () => {
    deactivateMutation.mutate(confirmDeactivation.activationId)
  }

  const { data: licensesData, isLoading } = useQuery({
    queryKey: ['licenses'],
    queryFn: async () => {
      const response = await fetch('/api/licenses')
      if (!response.ok) {
        throw new Error('Failed to fetch licenses')
      }
      return response.json()
    }
  })

  const licenses = licensesData?.licenses || []
  const stats = licensesData?.stats || {}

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
                        <MonitorIcon className="h-4 w-4 mr-1" />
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
                    <AlertTriangleIcon className="h-5 w-5 text-danger-600 mr-2" />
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
                        <div key={device.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">
                              {device.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              ID: {device.deviceId} • Última conexão: {new Date(device.lastSeen).toLocaleDateString('pt-BR')}
                            </p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="badge-success">Ativo</span>
                            <button
                              onClick={() => handleDeactivateClick(device)}
                              disabled={deactivateMutation.isPending}
                              className="btn-danger btn-sm"
                              title="Desativar este dispositivo"
                            >
                              {deactivateMutation.isPending && confirmDeactivation.activationId === device.id ? (
                                <LoaderIcon className="h-3 w-3 animate-spin" />
                              ) : (
                                <TrashIcon className="h-3 w-3" />
                              )}
                            </button>
                          </div>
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

      {/* Confirmation Modal */}
      {confirmDeactivation.show && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                <TrashIcon className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mt-4">
                Desativar Dispositivo
              </h3>
              <div className="mt-2 px-7 py-3">
                <p className="text-sm text-gray-500">
                  Tem certeza que deseja desativar o dispositivo <strong>"{confirmDeactivation.deviceName}"</strong>?
                </p>
                <p className="text-xs text-gray-400 mt-2">
                  ID: {confirmDeactivation.deviceId}
                </p>
                <p className="text-xs text-red-600 mt-2">
                  Esta ação não pode ser desfeita. O dispositivo precisará ser ativado novamente para continuar usando o MMOSinal.
                </p>
              </div>
              <div className="flex gap-3 px-7 py-3">
                <button
                  onClick={() => setConfirmDeactivation({ show: false, deviceId: '', deviceName: '', activationId: '' })}
                  disabled={deactivateMutation.isPending}
                  className="btn-secondary w-full"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmDeactivationAction}
                  disabled={deactivateMutation.isPending}
                  className="btn-danger w-full"
                >
                  {deactivateMutation.isPending ? (
                    <>
                      <LoaderIcon className="h-4 w-4 mr-2 animate-spin" />
                      Desativando...
                    </>
                  ) : (
                    <>
                      <TrashIcon className="h-4 w-4 mr-2" />
                      Desativar
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}