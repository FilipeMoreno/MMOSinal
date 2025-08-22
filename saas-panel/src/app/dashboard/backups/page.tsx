'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { 
  CloudIcon,
  DownloadIcon,
  TrashIcon,
  EyeIcon,
  CalendarIcon,
  HardDriveIcon,
  ClockIcon,
  ServerIcon,
  PlusIcon,
  RefreshCwIcon
} from 'lucide-react'
import { formatDistance } from 'date-fns'
import { ptBR } from 'date-fns/locale'

// Mock data for user's cloud backups
const mockBackups = [
  {
    id: '1',
    backupName: 'backup-automatico-2024-01-20',
    cloudKey: 'backups/user123/backup-automatico-2024-01-20.mmosinal',
    fileSize: 2456789123, // bytes
    backupHash: 'sha256:abcd1234...',
    appVersion: '1.3.3',
    deviceName: 'PC-Secretaria-01',
    uploadDate: '2024-01-20T03:00:00Z',
    retentionUntil: '2024-04-20T03:00:00Z',
    status: 'uploaded',
    downloadCount: 0,
    lastDownloaded: null,
    storageProvider: 'cloudflare_r2',
    compressionRatio: 0.65
  },
  {
    id: '2',
    backupName: 'backup-manual-2024-01-15',
    cloudKey: 'backups/user123/backup-manual-2024-01-15.mmosinal',
    fileSize: 1987654321,
    backupHash: 'sha256:efgh5678...',
    appVersion: '1.3.2',
    deviceName: 'PC-Secretaria-01',
    uploadDate: '2024-01-15T14:30:00Z',
    retentionUntil: '2024-04-15T14:30:00Z',
    status: 'uploaded',
    downloadCount: 2,
    lastDownloaded: '2024-01-18T10:15:00Z',
    storageProvider: 'cloudflare_r2',
    compressionRatio: 0.72
  },
  {
    id: '3',
    backupName: 'backup-pre-atualizacao-2024-01-10',
    cloudKey: 'backups/user123/backup-pre-atualizacao-2024-01-10.mmosinal',
    fileSize: 1654321987,
    backupHash: 'sha256:ijkl9012...',
    appVersion: '1.3.1',
    deviceName: 'PC-Secretaria-01',
    uploadDate: '2024-01-10T09:45:00Z',
    retentionUntil: '2024-04-10T09:45:00Z',
    status: 'uploaded',
    downloadCount: 1,
    lastDownloaded: '2024-01-12T16:20:00Z',
    storageProvider: 'cloudflare_r2',
    compressionRatio: 0.68
  }
]

const formatBytes = (bytes: number) => {
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  if (bytes === 0) return '0 Bytes'
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + ' ' + sizes[i]
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'uploaded':
      return 'badge-success'
    case 'uploading':
      return 'badge-warning'
    case 'failed':
      return 'badge-danger'
    case 'deleted':
      return 'badge-gray'
    default:
      return 'badge-gray'
  }
}

const getStatusText = (status: string) => {
  switch (status) {
    case 'uploaded':
      return 'Disponível'
    case 'uploading':
      return 'Enviando'
    case 'failed':
      return 'Falhou'
    case 'deleted':
      return 'Excluído'
    default:
      return 'Desconhecido'
  }
}

export default function CloudBackupsPage() {
  const [selectedBackup, setSelectedBackup] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const { data: backups, isLoading, refetch } = useQuery({
    queryKey: ['cloud-backups'],
    queryFn: async () => {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      return mockBackups
    }
  })

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await refetch()
    setIsRefreshing(false)
  }

  const handleDownload = async (backupId: string) => {
    // Implementation for downloading backup
    console.log('Downloading backup:', backupId)
  }

  const handleDelete = async (backupId: string) => {
    // Implementation for deleting backup
    console.log('Deleting backup:', backupId)
  }

  // Calculate total storage used
  const totalStorage = backups?.reduce((sum, backup) => sum + backup.fileSize, 0) || 0
  const storageLimit = 10 * 1024 * 1024 * 1024 // 10 GB in bytes
  const storageUsagePercent = (totalStorage / storageLimit) * 100

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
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
          <h1 className="text-2xl font-bold text-gray-900">Backups na Nuvem</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gerencie seus backups armazenados na nuvem
          </p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="btn-secondary"
          >
            <RefreshCwIcon className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
          <button className="btn-primary">
            <PlusIcon className="h-4 w-4 mr-2" />
            Novo Backup
          </button>
        </div>
      </div>

      {/* Storage usage */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Uso de Armazenamento</h3>
          <span className="text-sm text-gray-500">
            {formatBytes(totalStorage)} de {formatBytes(storageLimit)} usados
          </span>
        </div>
        
        <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
          <div 
            className={`h-2 rounded-full ${storageUsagePercent > 90 ? 'bg-danger-600' : storageUsagePercent > 70 ? 'bg-warning-600' : 'bg-success-600'}`}
            style={{ width: `${Math.min(storageUsagePercent, 100)}%` }}
          ></div>
        </div>
        
        <div className="flex justify-between text-sm text-gray-600">
          <span>{storageUsagePercent.toFixed(1)}% usado</span>
          <span>{backups?.length || 0} backups</span>
        </div>
        
        {storageUsagePercent > 90 && (
          <div className="mt-3 p-3 bg-danger-50 rounded-md">
            <p className="text-sm text-danger-700">
              Seu armazenamento está quase cheio. Considere excluir backups antigos ou fazer upgrade do plano.
            </p>
          </div>
        )}
      </div>

      {/* Backups list */}
      <div className="space-y-4">
        {backups?.map((backup) => (
          <div key={backup.id} className="card">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-4">
                  <div className="flex-shrink-0">
                    <div className="h-10 w-10 bg-primary-100 rounded-lg flex items-center justify-center">
                      <CloudIcon className="h-6 w-6 text-primary-600" />
                    </div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3">
                      <h3 className="text-lg font-medium text-gray-900 truncate">
                        {backup.backupName}
                      </h3>
                      <span className={getStatusColor(backup.status)}>
                        {getStatusText(backup.status)}
                      </span>
                    </div>
                    
                    <div className="mt-1 flex items-center space-x-6 text-sm text-gray-500">
                      <div className="flex items-center">
                        <HardDriveIcon className="h-4 w-4 mr-1" />
                        {formatBytes(backup.fileSize)}
                      </div>
                      <div className="flex items-center">
                        <CalendarIcon className="h-4 w-4 mr-1" />
                        {formatDistance(new Date(backup.uploadDate), new Date(), { addSuffix: true, locale: ptBR })}
                      </div>
                      <div className="flex items-center">
                        <ServerIcon className="h-4 w-4 mr-1" />
                        {backup.deviceName}
                      </div>
                      {backup.downloadCount > 0 && (
                        <div className="flex items-center">
                          <DownloadIcon className="h-4 w-4 mr-1" />
                          {backup.downloadCount} downloads
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded details */}
                {selectedBackup === backup.id && (
                  <div className="mt-4 pt-4 border-t space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-700">Versão do App:</span>
                        <p className="text-gray-900">{backup.appVersion}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Taxa de Compressão:</span>
                        <p className="text-gray-900">{(backup.compressionRatio * 100).toFixed(0)}%</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Hash SHA256:</span>
                        <p className="text-gray-900 font-mono text-xs">{backup.backupHash}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Data de Upload:</span>
                        <p className="text-gray-900">{new Date(backup.uploadDate).toLocaleString('pt-BR')}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Retenção até:</span>
                        <p className="text-gray-900">{new Date(backup.retentionUntil).toLocaleDateString('pt-BR')}</p>
                      </div>
                      {backup.lastDownloaded && (
                        <div>
                          <span className="font-medium text-gray-700">Último Download:</span>
                          <p className="text-gray-900">{new Date(backup.lastDownloaded).toLocaleString('pt-BR')}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex-shrink-0 ml-4 flex items-center space-x-2">
                <button
                  onClick={() => setSelectedBackup(selectedBackup === backup.id ? null : backup.id)}
                  className="btn-secondary btn-sm"
                >
                  <EyeIcon className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDownload(backup.id)}
                  className="btn-primary btn-sm"
                >
                  <DownloadIcon className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(backup.id)}
                  className="btn-danger btn-sm"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty state */}
      {(!backups || backups.length === 0) && (
        <div className="text-center py-12">
          <CloudIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">Nenhum backup na nuvem</h3>
          <p className="mt-1 text-sm text-gray-500">
            Você ainda não possui backups armazenados na nuvem. Configure o backup automático no MMOSinal.
          </p>
          <div className="mt-6">
            <button className="btn-primary">
              <PlusIcon className="h-4 w-4 mr-2" />
              Configurar Backup Automático
            </button>
          </div>
        </div>
      )}

      {/* Backup retention info */}
      <div className="card bg-blue-50 border-blue-200">
        <div className="flex items-start space-x-3">
          <ClockIcon className="h-5 w-5 text-blue-600 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-blue-900">Política de Retenção</h4>
            <p className="text-sm text-blue-700 mt-1">
              Os backups são mantidos por 90 dias por padrão. Backups mais antigos são automaticamente excluídos 
              para liberar espaço. Você pode fazer download dos backups importantes antes da expiração.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}