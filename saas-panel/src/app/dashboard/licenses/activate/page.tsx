'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query'
import { 
  KeyIcon, 
  MonitorIcon, 
  CheckCircleIcon,
  AlertTriangleIcon,
  ArrowLeftIcon,
  CopyIcon,
  DownloadIcon,
  QrCodeIcon,
  ShoppingCartIcon,
  LoaderIcon
} from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'

async function activateLicense(data: {
  deviceId: string
  deviceName: string
  licenseKey?: string
}) {
  const response = await fetch('/api/licenses/activate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to activate license')
  }
  return response.json()
}

async function fetchUserLicenses() {
  const response = await fetch('/api/licenses')
  if (!response.ok) throw new Error('Failed to fetch licenses')
  return response.json()
}

export default function ActivateLicensePage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const searchParams = useSearchParams()
  
  const [activationMethod, setActivationMethod] = useState<'auto' | 'manual'>('auto')
  const [deviceInfo, setDeviceInfo] = useState({
    deviceId: '',
    deviceName: '',
    licenseKey: ''
  })
  const [activationCode, setActivationCode] = useState('')
  const [isActivated, setIsActivated] = useState(false)
  const [activatedLicense, setActivatedLicense] = useState<any>(null)
  const [urlDeviceId, setUrlDeviceId] = useState('')
  const [syncStatus, setSyncStatus] = useState<'pending' | 'syncing' | 'synced' | 'failed'>('pending')

  // Fetch user licenses to check availability
  const { data: licenses, isLoading: licensesLoading, error: licensesError } = useQuery({
    queryKey: ['licenses'],
    queryFn: fetchUserLicenses
  })

  // Check for deviceId in URL parameters and auto-populate
  useEffect(() => {
    const deviceIdFromUrl = searchParams.get('deviceId')
    if (deviceIdFromUrl) {
      setUrlDeviceId(deviceIdFromUrl)
      setDeviceInfo(prev => ({
        ...prev,
        deviceId: deviceIdFromUrl,
        deviceName: `MMOSinal - ${new Date().toLocaleDateString()}`
      }))
      // Set to auto activation when coming from desktop app
      setActivationMethod('auto')
    }
  }, [searchParams])

  const activateMutation = useMutation({
    mutationFn: activateLicense,
    onSuccess: (data) => {
      setIsActivated(true)
      setActivatedLicense(data)
      setActivationCode(data.activationCode)
      queryClient.invalidateQueries({ queryKey: ['licenses'] })
      
      if (urlDeviceId) {
        toast.success('Dispositivo ativado! Sincronizando com o aplicativo...')
        // Tentar sincronizar com o aplicativo desktop
        syncWithDesktopApp(data)
      } else {
        toast.success('Licença ativada com sucesso!')
      }
    },
    onError: (error: any) => {
      toast.error(error.message)
    }
  })

  // Check if user has available licenses
  const licensesArray = licenses?.licenses || []
  const availableLicenses = licensesArray.filter((license: any) => 
    license.status === 'active' && license.activations < license.maxActivations
  ) || []

  const handleAutoActivation = () => {
    // Use deviceId from URL if available, otherwise generate one
    const deviceId = urlDeviceId || generateDeviceId()
    const deviceName = urlDeviceId 
      ? `MMOSinal - ${new Date().toLocaleDateString()}`
      : `${navigator.platform} - ${new Date().toLocaleDateString()}`
    
    activateMutation.mutate({
      deviceId,
      deviceName
    })
  }

  const handleManualActivation = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!deviceInfo.deviceId || !deviceInfo.deviceName) {
      toast.error('Preencha todas as informações do dispositivo')
      return
    }

    activateMutation.mutate({
      deviceId: deviceInfo.deviceId,
      deviceName: deviceInfo.deviceName,
      licenseKey: deviceInfo.licenseKey || undefined
    })
  }

  const generateDeviceId = () => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    ctx!.textBaseline = 'top'
    ctx!.font = '14px Arial'
    ctx!.fillText('Device fingerprint', 2, 2)
    
    const fingerprint = canvas.toDataURL()
    const deviceInfo = `${navigator.userAgent}-${navigator.language}-${screen.width}x${screen.height}`
    
    return btoa(fingerprint + deviceInfo).substring(0, 16)
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success('Copiado para a área de transferência!')
  }

  const syncWithDesktopApp = async (licenseData: any) => {
    setSyncStatus('syncing')
    
    try {
      // Método 1: Tentar abrir o aplicativo via URL scheme
      const syncUrl = `mmosinal://license-activated?` + 
        `licenseKey=${encodeURIComponent(licenseData.licenseKey)}&` +
        `activationCode=${encodeURIComponent(licenseData.activationCode)}&` +
        `deviceId=${encodeURIComponent(licenseData.deviceId)}&` +
        `validUntil=${encodeURIComponent(licenseData.validUntil)}`
      
      // Tentar abrir o URL scheme
      window.location.href = syncUrl
      
      // Método 2: Fazer polling para verificar se o app recebeu a ativação
      let attempts = 0
      const maxAttempts = 10 // 30 segundos (10 x 3s)
      
      const pollActivationStatus = async () => {
        try {
          const response = await fetch(`/api/licenses/activation-status?deviceId=${licenseData.deviceId}`)
          if (response.ok) {
            const status = await response.json()
            if (status.synced || status.lastSeen > licenseData.activatedAt) {
              setSyncStatus('synced')
              toast.success('Sincronização concluída! O MMOSinal foi atualizado.')
              return
            }
          }
        } catch (error) {
          console.log('Polling error:', error)
        }
        
        attempts++
        if (attempts < maxAttempts) {
          setTimeout(pollActivationStatus, 3000) // Tentar novamente em 3 segundos
        } else {
          setSyncStatus('failed')
          // Não mostrar erro, apenas deixar as instruções manuais
        }
      }
      
      // Aguardar 2 segundos antes de começar o polling (dar tempo para o app abrir)
      setTimeout(pollActivationStatus, 2000)
      
    } catch (error) {
      console.error('Sync error:', error)
      setSyncStatus('failed')
    }
  }

  const downloadActivationFile = () => {
    const activationData = {
      licenseKey: activatedLicense.licenseKey,
      activationCode: activationCode,
      deviceId: activatedLicense.deviceId,
      deviceName: activatedLicense.deviceName,
      activatedAt: new Date().toISOString(),
      validUntil: activatedLicense.validUntil,
      features: activatedLicense.features
    }

    const blob = new Blob([JSON.stringify(activationData, null, 2)], {
      type: 'application/json'
    })
    
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `mmosinal-license-${activatedLicense.deviceId}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    toast.success('Arquivo de ativação baixado!')
  }

  // Loading state
  if (licensesLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center py-12">
          <LoaderIcon className="h-8 w-8 animate-spin text-gray-400" />
          <span className="ml-2 text-gray-600">Carregando...</span>
        </div>
      </div>
    )
  }

  // No licenses available
  if (!licensesLoading && availableLicenses.length === 0) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <Link 
            href="/dashboard/licenses"
            className="flex items-center text-gray-500 hover:text-gray-700"
          >
            <ArrowLeftIcon className="h-5 w-5 mr-1" />
            Voltar
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Ativar Nova Licença</h1>
            <p className="text-sm text-gray-500">
              Você precisa de uma licença ativa para continuar
            </p>
          </div>
        </div>

        {/* No licenses message */}
        <div className="card text-center py-12">
          <div className="mx-auto h-12 w-12 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
            <ShoppingCartIcon className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Nenhuma Licença Disponível
          </h3>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            {licensesArray.length > 0 
              ? "Todas as suas licenças já atingiram o limite máximo de ativações. Compre uma nova licença ou desative um dispositivo." 
              : "Você ainda não possui nenhuma licença. Adquira uma licença para ativar o MMOSinal."
            }
          </p>
          
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/dashboard/billing" className="btn-primary">
              <ShoppingCartIcon className="h-4 w-4 mr-2" />
              Comprar Licença
            </Link>
            {licensesArray.length > 0 && (
              <Link href="/dashboard/licenses" className="btn-secondary">
                Gerenciar Licenças
              </Link>
            )}
          </div>

          {urlDeviceId && (
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Dispositivo detectado:</strong> {urlDeviceId}
              </p>
              <p className="text-xs text-blue-600 mt-1">
                Após comprar uma licença, você será redirecionado automaticamente para ativar este dispositivo.
              </p>
            </div>
          )}
        </div>
      </div>
    )
  }

  if (isActivated) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <Link 
            href="/dashboard/licenses"
            className="flex items-center text-gray-500 hover:text-gray-700"
          >
            <ArrowLeftIcon className="h-5 w-5 mr-1" />
            Voltar
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Licença Ativada com Sucesso!</h1>
            <p className="text-sm text-gray-500">
              Sua licença foi ativada e está pronta para uso
            </p>
          </div>
        </div>

        {/* Success message */}
        <div className="card bg-success-50 border-success-200">
          <div className="flex items-start space-x-3">
            <CheckCircleIcon className="h-6 w-6 text-success-600 mt-1" />
            <div className="flex-1">
              <h3 className="text-lg font-medium text-success-900">
                Ativação Concluída
              </h3>
              <p className="text-success-700 mt-1">
                Sua licença foi ativada com sucesso. Use as informações abaixo para configurar o MMOSinal.
              </p>
            </div>
          </div>
        </div>

        {/* License details */}
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Detalhes da Licença</h3>
          
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500">Chave da Licença</dt>
              <dd className="mt-1 flex items-center space-x-2">
                <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                  {activatedLicense.licenseKey}
                </code>
                <button
                  onClick={() => copyToClipboard(activatedLicense.licenseKey)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <CopyIcon className="h-4 w-4" />
                </button>
              </dd>
            </div>
            
            <div>
              <dt className="text-sm font-medium text-gray-500">Código de Ativação</dt>
              <dd className="mt-1 flex items-center space-x-2">
                <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                  {activationCode}
                </code>
                <button
                  onClick={() => copyToClipboard(activationCode)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <CopyIcon className="h-4 w-4" />
                </button>
              </dd>
            </div>
            
            <div>
              <dt className="text-sm font-medium text-gray-500">Dispositivo</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {activatedLicense.deviceName}
              </dd>
            </div>
            
            <div>
              <dt className="text-sm font-medium text-gray-500">Válida até</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {new Date(activatedLicense.validUntil).toLocaleDateString('pt-BR')}
              </dd>
            </div>
          </dl>
        </div>

        {/* Instructions */}
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {urlDeviceId ? 'Próximos Passos' : 'Como usar no MMOSinal'}
          </h3>
          
          {urlDeviceId ? (
            <div className="space-y-4">
              {/* Sync status */}
              {syncStatus === 'syncing' && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <LoaderIcon className="h-6 w-6 text-blue-600 mt-1 animate-spin" />
                    <div className="flex-1">
                      <h4 className="font-medium text-blue-900 mb-2">Sincronizando...</h4>
                      <p className="text-sm text-blue-800">
                        Enviando dados de ativação para o MMOSinal. Aguarde um momento...
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              {syncStatus === 'synced' && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <CheckCircleIcon className="h-6 w-6 text-green-600 mt-1" />
                    <div className="flex-1">
                      <h4 className="font-medium text-green-900 mb-2">Sincronização Concluída!</h4>
                      <p className="text-sm text-green-800">
                        O dispositivo <code className="bg-green-100 px-1 rounded">{urlDeviceId}</code> foi ativado e sincronizado com sucesso! 
                        O MMOSinal já está pronto para uso.
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              {(syncStatus === 'pending' || syncStatus === 'failed') && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <CheckCircleIcon className="h-6 w-6 text-green-600 mt-1" />
                    <div className="flex-1">
                      <h4 className="font-medium text-green-900 mb-2">Ativação Concluída</h4>
                      <p className="text-sm text-green-800">
                        O dispositivo <code className="bg-green-100 px-1 rounded">{urlDeviceId}</code> foi ativado com sucesso! 
                        {syncStatus === 'failed' ? 'Siga as instruções abaixo para finalizar.' : 'Você pode fechar esta janela e voltar ao MMOSinal.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">Se o MMOSinal não ativou automaticamente:</h4>
                <ol className="list-decimal list-inside space-y-1 text-sm text-blue-800">
                  <li>Feche e reabra o MMOSinal</li>
                  <li>Ou vá em "Configurações" → "Licença" e clique em "Verificar Ativação"</li>
                  <li>Ou use os códigos abaixo para ativação manual</li>
                </ol>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">Opção 1: Ativação Automática (Recomendado)</h4>
                <ol className="list-decimal list-inside space-y-1 text-sm text-blue-800">
                  <li>Baixe o arquivo de ativação clicando no botão abaixo</li>
                  <li>Abra o MMOSinal no seu computador</li>
                  <li>Vá em "Configurações" → "Licença"</li>
                  <li>Clique em "Importar Licença" e selecione o arquivo baixado</li>
                  <li>O MMOSinal será ativado automaticamente</li>
                </ol>
              </div>
              
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">Opção 2: Ativação Manual</h4>
                <ol className="list-decimal list-inside space-y-1 text-sm text-gray-700">
                  <li>Abra o MMOSinal no seu computador</li>
                  <li>Vá em "Configurações" → "Licença"</li>
                  <li>Cole a chave da licença: <code className="bg-gray-200 px-1 rounded">{activatedLicense.licenseKey}</code></li>
                  <li>Digite o código de ativação: <code className="bg-gray-200 px-1 rounded">{activationCode}</code></li>
                  <li>Clique em "Ativar"</li>
                </ol>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4">
          {urlDeviceId && syncStatus !== 'synced' && (
            <button
              onClick={() => syncWithDesktopApp(activatedLicense)}
              disabled={syncStatus === 'syncing'}
              className="btn-primary flex items-center justify-center"
            >
              {syncStatus === 'syncing' ? (
                <>
                  <LoaderIcon className="h-4 w-4 mr-2 animate-spin" />
                  Sincronizando...
                </>
              ) : (
                <>
                  <MonitorIcon className="h-4 w-4 mr-2" />
                  Tentar Sincronizar Novamente
                </>
              )}
            </button>
          )}
          
          {urlDeviceId && (
            <button
              onClick={() => {
                window.location.href = 'mmosinal://open'
              }}
              className="btn-secondary flex items-center justify-center"
            >
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Voltar ao MMOSinal
            </button>
          )}
          
          <button
            onClick={downloadActivationFile}
            className="btn-secondary flex items-center justify-center"
          >
            <DownloadIcon className="h-4 w-4 mr-2" />
            Baixar Arquivo de Ativação
          </button>
          
          {!urlDeviceId && (
            <>
              <Link href="/dashboard/licenses" className="btn-secondary flex items-center justify-center">
                Ver Minhas Licenças
              </Link>
              
              <Link href="/dashboard/tickets/new" className="btn-secondary flex items-center justify-center">
                Precisa de Ajuda?
              </Link>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Link 
          href="/dashboard/licenses"
          className="flex items-center text-gray-500 hover:text-gray-700"
        >
          <ArrowLeftIcon className="h-5 w-5 mr-1" />
          Voltar
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ativar Nova Licença</h1>
          <p className="text-sm text-gray-500">
            Ative uma licença para usar no MMOSinal
          </p>
        </div>
      </div>

      {/* Device detected notification */}
      {urlDeviceId && (
        <div className="card bg-blue-50 border-blue-200">
          <div className="flex items-start space-x-3">
            <MonitorIcon className="h-6 w-6 text-blue-600 mt-1" />
            <div className="flex-1">
              <h3 className="text-lg font-medium text-blue-900">
                Dispositivo Detectado
              </h3>
              <p className="text-blue-700 mt-1">
                O MMOSinal está solicitando ativação para o dispositivo: <code className="bg-blue-100 px-2 py-1 rounded">{urlDeviceId}</code>
              </p>
              <p className="text-sm text-blue-600 mt-2">
                Clique em "Ativar Automaticamente" para concluir a ativação.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Available licenses info */}
      <div className="card bg-green-50 border-green-200">
        <div className="flex items-start space-x-3">
          <KeyIcon className="h-6 w-6 text-green-600 mt-1" />
          <div className="flex-1">
            <h3 className="text-lg font-medium text-green-900">
              Licenças Disponíveis
            </h3>
            <p className="text-green-700 mt-1">
              Você possui <strong>{availableLicenses.length}</strong> licença(s) disponível(is) para ativação.
            </p>
            <div className="mt-2 space-y-1">
              {availableLicenses.slice(0, 3).map((license: any) => (
                <div key={license.id} className="text-sm text-green-600">
                  • {license.type.toUpperCase()} - {license.maxActivations - license.activations} ativação(ões) restante(s)
                </div>
              ))}
              {availableLicenses.length > 3 && (
                <div className="text-sm text-green-600">
                  • E mais {availableLicenses.length - 3} licença(s)...
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Activation method selection */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          {urlDeviceId ? 'Confirmar Ativação' : 'Escolha o Método de Ativação'}
        </h3>
        
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            onClick={() => setActivationMethod('auto')}
            className={`p-4 border-2 rounded-lg text-left transition-colors ${
              activationMethod === 'auto'
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0">
                <MonitorIcon className={`h-6 w-6 ${
                  activationMethod === 'auto' ? 'text-primary-600' : 'text-gray-400'
                }`} />
              </div>
              <div>
                <h4 className="font-medium text-gray-900">
                  {urlDeviceId ? 'Ativar Dispositivo' : 'Ativação Automática'}
                </h4>
                <p className="text-sm text-gray-500">
                  {urlDeviceId 
                    ? 'Ativar o dispositivo detectado automaticamente'
                    : 'Detecta automaticamente as informações do dispositivo'
                  }
                </p>
              </div>
            </div>
          </button>
          
          <button
            onClick={() => setActivationMethod('manual')}
            className={`p-4 border-2 rounded-lg text-left transition-colors ${
              activationMethod === 'manual'
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0">
                <KeyIcon className={`h-6 w-6 ${
                  activationMethod === 'manual' ? 'text-primary-600' : 'text-gray-400'
                }`} />
              </div>
              <div>
                <h4 className="font-medium text-gray-900">Ativação Manual</h4>
                <p className="text-sm text-gray-500">
                  Insira manualmente as informações do dispositivo
                </p>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Auto activation */}
      {activationMethod === 'auto' && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Ativação Automática</h3>
          
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <MonitorIcon className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-blue-900">Detecção Automática de Dispositivo</h4>
                  <p className="text-sm text-blue-700 mt-1">
                    O sistema irá gerar automaticamente um ID único para este dispositivo baseado nas 
                    características do seu navegador e sistema. Isso garante que a licença seja vinculada 
                    especificamente a este computador.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-2">
                {urlDeviceId ? 'Informações do dispositivo:' : 'Informações que serão detectadas:'}
              </h4>
              <ul className="text-sm text-gray-600 space-y-1">
                {urlDeviceId ? (
                  <>
                    <li>• Device ID: {urlDeviceId}</li>
                    <li>• Nome: MMOSinal - {new Date().toLocaleDateString()}</li>
                    <li>• Origem: Aplicativo Desktop</li>
                    <li>• Data de ativação: {new Date().toLocaleString('pt-BR')}</li>
                  </>
                ) : (
                  <>
                    <li>• Platform: {navigator.platform}</li>
                    <li>• Idioma: {navigator.language}</li>
                    <li>• Resolução: {screen.width}x{screen.height}</li>
                    <li>• Data de ativação: {new Date().toLocaleString('pt-BR')}</li>
                  </>
                )}
              </ul>
            </div>
            
            <button
              onClick={handleAutoActivation}
              disabled={activateMutation.isPending}
              className="btn-primary w-full"
            >
              {activateMutation.isPending 
                ? 'Ativando...' 
                : urlDeviceId 
                  ? `Ativar Dispositivo ${urlDeviceId}`
                  : 'Ativar Licença Automaticamente'
              }
            </button>
          </div>
        </div>
      )}

      {/* Manual activation */}
      {activationMethod === 'manual' && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Ativação Manual</h3>
          
          <form onSubmit={handleManualActivation} className="space-y-4">
            <div>
              <label htmlFor="deviceId" className="label">
                ID do Dispositivo *
              </label>
              <input
                id="deviceId"
                type="text"
                value={deviceInfo.deviceId}
                onChange={(e) => setDeviceInfo(prev => ({ ...prev, deviceId: e.target.value }))}
                className="input"
                placeholder="ex: PC-SECRETARIA-01"
                required
              />
              <p className="mt-1 text-sm text-gray-500">
                Um identificador único para este dispositivo (somente letras, números e hífens)
              </p>
            </div>
            
            <div>
              <label htmlFor="deviceName" className="label">
                Nome do Dispositivo *
              </label>
              <input
                id="deviceName"
                type="text"
                value={deviceInfo.deviceName}
                onChange={(e) => setDeviceInfo(prev => ({ ...prev, deviceName: e.target.value }))}
                className="input"
                placeholder="ex: Computador da Secretaria"
                required
              />
              <p className="mt-1 text-sm text-gray-500">
                Um nome descritivo para identificar este dispositivo
              </p>
            </div>
            
            <div>
              <label htmlFor="licenseKey" className="label">
                Chave da Licença (Opcional)
              </label>
              <input
                id="licenseKey"
                type="text"
                value={deviceInfo.licenseKey}
                onChange={(e) => setDeviceInfo(prev => ({ ...prev, licenseKey: e.target.value }))}
                className="input"
                placeholder="ex: MM-BASIC-12345678"
              />
              <p className="mt-1 text-sm text-gray-500">
                Deixe em branco para usar uma licença disponível da sua conta
              </p>
            </div>
            
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <AlertTriangleIcon className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-yellow-900">Importante</h4>
                  <p className="text-sm text-yellow-700 mt-1">
                    Certifique-se de que o ID do dispositivo seja único e não esteja sendo usado 
                    em outro local. Cada licença tem um limite de ativações simultâneas.
                  </p>
                </div>
              </div>
            </div>
            
            <button
              type="submit"
              disabled={activateMutation.isPending}
              className="btn-primary w-full"
            >
              {activateMutation.isPending ? 'Ativando...' : 'Ativar Licença'}
            </button>
          </form>
        </div>
      )}

      {/* Help section */}
      <div className="card bg-gray-50">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Precisa de Ajuda?</h3>
        
        <div className="space-y-3">
          <div className="flex items-start space-x-3">
            <QrCodeIcon className="h-5 w-5 text-gray-400 mt-0.5" />
            <div>
              <h4 className="font-medium text-gray-900">Como obter o ID do dispositivo?</h4>
              <p className="text-sm text-gray-600">
                No MMOSinal, vá em "Ajuda" → "Informações do Sistema" para ver o ID sugerido para este computador.
              </p>
            </div>
          </div>
          
          <div className="flex items-start space-x-3">
            <KeyIcon className="h-5 w-5 text-gray-400 mt-0.5" />
            <div>
              <h4 className="font-medium text-gray-900">Problemas com a ativação?</h4>
              <p className="text-sm text-gray-600">
                Verifique se você não excedeu o limite de ativações da sua licença. 
                Se precisar desativar um dispositivo, acesse "Minhas Licenças".
              </p>
            </div>
          </div>
        </div>
        
        <div className="mt-4 pt-4 border-t border-gray-200">
          <Link href="/dashboard/tickets/new" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
            Abrir chamado de suporte →
          </Link>
        </div>
      </div>
    </div>
  )
}