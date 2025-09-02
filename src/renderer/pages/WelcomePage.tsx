import React, { useState } from 'react'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { Alert, AlertDescription } from '../components/ui/alert'
import { Progress } from '../components/ui/progress'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { 
  CheckCircle, 
  ArrowRight, 
  Sparkles, 
  Shield, 
  Cloud, 
  Music,
  User,
  Lock,
  Download,
  Upload,
  RefreshCw,
  AlertCircle
} from 'lucide-react'

interface WelcomePageProps {
  onComplete: () => void
}

type WelcomeStep = 'welcome' | 'login' | 'backup' | 'complete'

const WelcomePage: React.FC<WelcomePageProps> = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = useState<WelcomeStep>('welcome')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string>('')
  
  // Login form state
  const [loginForm, setLoginForm] = useState({
    email: '',
    password: ''
  })
  
  // Backup restoration state
  const [backupOption, setBackupOption] = useState<'none' | 'file' | 'cloud'>('none')
  const [restoreProgress, setRestoreProgress] = useState(0)
  const [hasActiveLicense, setHasActiveLicense] = useState(false)

  const handleStart = () => {
    setCurrentStep('login')
  }

  const handleLogin = async () => {
    if (!window.electronAPI?.license) return
    
    try {
      setIsLoading(true)
      setError('')
      
      // Validate form
      if (!loginForm.email.trim() || !loginForm.password.trim()) {
        setError('Email e senha são obrigatórios')
        return
      }

      // Attempt login with credentials
      const result = await window.electronAPI.license.activateLicenseWithCredentials({
        email: loginForm.email,
        password: loginForm.password
      })

      if (result.success) {
        // Check if user now has active license for cloud backup
        const licenseStatus = await window.electronAPI.license?.getStatus?.()
        setHasActiveLicense(licenseStatus?.licensed || licenseStatus?.isTrialActive || false)
        setCurrentStep('backup')
      } else {
        setError(result.error || 'Falha na autenticação')
      }
      
    } catch (error) {
      console.error('Login error:', error)
      setError('Erro ao fazer login. Tente novamente.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSkipLogin = () => {
    setHasActiveLicense(false) // No license if skipped login
    setCurrentStep('backup')
  }

  const handleRestoreFromFile = async () => {
    if (!window.electronAPI?.backup) return
    
    try {
      setIsLoading(true)
      setRestoreProgress(0)
      setError('')
      
      // First select the backup file
      const fileSelection = await window.electronAPI.backup.selectFile()
      if (!fileSelection.success || !fileSelection.filePath) {
        // User cancelled file selection or error occurred
        if (fileSelection.error) {
          setError(fileSelection.error)
        }
        return
      }
      
      // Validate the backup file
      const validation = await window.electronAPI.backup.validate(fileSelection.filePath)
      if (!validation.valid) {
        setError(validation.error || 'Arquivo de backup inválido')
        return
      }
      
      setRestoreProgress(25)
      
      // Restore from the selected file
      const result = await window.electronAPI.backup.restoreFromFile(fileSelection.filePath)
      if (result.success) {
        setRestoreProgress(100)
        
        // Show success message briefly before restart
        setCurrentStep('complete')
        
        // Restart the application after 3 seconds to reload all data
        setTimeout(async () => {
          console.log('Restarting application after successful backup restoration...')
          await window.electronAPI?.app?.restart()
        }, 3000)
      } else {
        setError(result.error || 'Erro ao restaurar backup')
      }
    } catch (error) {
      console.error('Restore error:', error)
      setError('Erro ao restaurar backup do arquivo')
    } finally {
      setIsLoading(false)
    }
  }

  const handleRestoreFromCloud = async () => {
    if (!window.electronAPI?.cloudBackup) return
    
    try {
      setIsLoading(true)
      setRestoreProgress(0)
      setError('')
      
      // Check if cloud backup is available (requires active license)
      const isAvailable = await window.electronAPI.cloudBackup.isAvailable()
      if (!isAvailable) {
        setError('Backup na nuvem requer licença ativa. Faça login primeiro na etapa anterior.')
        return
      }

      setRestoreProgress(10)

      // List available backups
      console.log('🔍 WelcomePage: Listando backups da nuvem...')
      const backups = await window.electronAPI.cloudBackup.list()
      console.log('📋 WelcomePage: Resposta da listagem:', backups)
      
      if (!backups.success || !backups.backups || backups.backups.length === 0) {
        const errorMsg = backups.error ? `Erro: ${backups.error}` : 'Nenhum backup encontrado na nuvem para esta conta'
        setError(errorMsg)
        return
      }

      setRestoreProgress(25)

      // For now, restore the most recent backup
      const mostRecent = backups.backups[0]
      console.log('Restaurando backup da nuvem:', mostRecent.name)
      
      // Create temporary file path for download
      const tempFileName = `restore-${Date.now()}.mmosinal`
      console.log('📋 WelcomePage: Tentando download direto do backup:', mostRecent.name, mostRecent.downloadUrl)
      
      // Use the regular download method (with multi-strategy retry logic)
      const downloadResult = await window.electronAPI.cloudBackup.download(mostRecent.id, tempFileName)
      console.log('📦 WelcomePage: Resultado do download:', downloadResult)
      
      if (downloadResult.success) {
        setRestoreProgress(75)
        // Restore from downloaded file
        const restoreResult = await window.electronAPI.backup.restoreFromFile(tempFileName)
        if (restoreResult.success) {
          setRestoreProgress(100)
          
          // Show success message briefly before restart
          setCurrentStep('complete')
          
          // Restart the application after 3 seconds to reload all data
          setTimeout(async () => {
            console.log('Restarting application after successful cloud backup restoration...')
            await window.electronAPI?.app?.restart()
          }, 3000)
        } else {
          setError(restoreResult.error || 'Erro ao restaurar backup da nuvem')
        }
      } else {
        // If download failed with authorization error, try to sync license first
        if (downloadResult.error?.includes('Unauthorized') || downloadResult.error?.includes('401')) {
          console.log('🔄 WelcomePage: Erro de autorização, tentando sincronizar licença...')
          try {
            await window.electronAPI.license.syncWithRemote()
            
            // Retry download after sync
            console.log('🔄 WelcomePage: Tentando download novamente após sincronização...')
            const retryDownloadResult = await window.electronAPI.cloudBackup.download(mostRecent.id, tempFileName)
            
            if (retryDownloadResult.success) {
              setRestoreProgress(75)
              const restoreResult = await window.electronAPI.backup.restoreFromFile(tempFileName)
              if (restoreResult.success) {
                setRestoreProgress(100)
                
                // Show success message briefly before restart
                setCurrentStep('complete')
                
                // Restart the application after 3 seconds to reload all data
                setTimeout(async () => {
                  console.log('Restarting application after successful cloud backup restoration (retry)...')
                  await window.electronAPI?.app?.restart()
                }, 3000)
                return
              } else {
                setError(restoreResult.error || 'Erro ao restaurar backup da nuvem')
                return
              }
            } else {
              setError(`Erro no download após sincronização: ${retryDownloadResult.error}`)
              return
            }
          } catch (syncError) {
            console.error('Erro na sincronização:', syncError)
            setError(`Erro de autorização no download. Tente fazer login novamente.`)
            return
          }
        }
        
        setError(downloadResult.error || 'Erro ao baixar backup da nuvem')
      }
      
    } catch (error) {
      console.error('Cloud restore error:', error)
      setError('Erro ao restaurar backup da nuvem. Verifique sua conexão e licença.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSkipBackup = () => {
    setCurrentStep('complete')
  }

  const handleFinish = async () => {
    try {
      // Mark app as initialized
      await window.electronAPI?.settings?.markInitialized()
      onComplete()
    } catch (error) {
      console.error('Error completing setup:', error)
      onComplete() // Continue anyway
    }
  }

  // Welcome Step
  if (currentStep === 'welcome') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <Card className="w-[600px] shadow-lg">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-full flex items-center justify-center mb-4">
              <Music className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Bem-vindo ao MMOSinal!
            </CardTitle>
            <CardDescription className="text-lg mt-2">
              Sistema Profissional de Gestão de Sinal Escolar
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-start space-x-3 p-4 bg-blue-50 rounded-lg">
                <Music className="w-6 h-6 text-blue-600 mt-1" />
                <div>
                  <h4 className="font-semibold text-blue-900">Gestão de Áudio</h4>
                  <p className="text-sm text-blue-700">Sistema completo para tocar músicas e sinais automaticamente</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3 p-4 bg-green-50 rounded-lg">
                <Shield className="w-6 h-6 text-green-600 mt-1" />
                <div>
                  <h4 className="font-semibold text-green-900">Confiável</h4>
                  <p className="text-sm text-green-700">Backup automático e sincronização na nuvem</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3 p-4 bg-purple-50 rounded-lg">
                <Sparkles className="w-6 h-6 text-purple-600 mt-1" />
                <div>
                  <h4 className="font-semibold text-purple-900">Inteligente</h4>
                  <p className="text-sm text-purple-700">Agendamento automático e controles manuais</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3 p-4 bg-orange-50 rounded-lg">
                <Cloud className="w-6 h-6 text-orange-600 mt-1" />
                <div>
                  <h4 className="font-semibold text-orange-900">Conectado</h4>
                  <p className="text-sm text-orange-700">Suporte técnico e atualizações automáticas</p>
                </div>
              </div>
            </div>
            
            <Alert>
              <Sparkles className="h-4 w-4 text-red-500" />
              <AlertDescription>
                <strong>Versão Profissional:</strong> Esta instalação inclui todas as funcionalidades premium, 
                backup na nuvem e suporte técnico especializado.
              </AlertDescription>
            </Alert>
          </CardContent>
          
          <CardFooter>
            <Button onClick={handleStart} className="w-full" size="lg">
              Vamos Começar
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  // Login Step
  if (currentStep === 'login') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <Card className="w-[500px] shadow-lg">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-full flex items-center justify-center mb-4">
              <User className="w-6 h-6 text-white" />
            </div>
            <CardTitle className="text-2xl">Vincular sua Conta</CardTitle>
            <CardDescription>
              Entre com suas credenciais para sincronizar com o sistema
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                disabled={isLoading}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="Sua senha"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                disabled={isLoading}
                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
              />
            </div>
          </CardContent>
          
          <CardFooter className="flex flex-col space-y-2">
            <Button 
              onClick={handleLogin} 
              disabled={isLoading || !loginForm.email.trim() || !loginForm.password.trim()}
              className="w-full"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Entrando...
                </>
              ) : (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Entrar
                </>
              )}
            </Button>
            
            <Button variant="outline" onClick={handleSkipLogin} className="w-full" disabled={isLoading}>
              Pular por Agora
            </Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  // Backup Step
  if (currentStep === 'backup') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <Card className="w-[600px] shadow-lg">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-gradient-to-br from-green-600 to-emerald-600 rounded-full flex items-center justify-center mb-4">
              <Download className="w-6 h-6 text-white" />
            </div>
            <CardTitle className="text-2xl">Restaurar Dados</CardTitle>
            <CardDescription>
              Você possui dados de uma instalação anterior?
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            {isLoading && (
              <div className="space-y-3">
                <Progress value={restoreProgress} className="w-full" />
                <p className="text-sm text-center text-muted-foreground">
                  Restaurando backup... {restoreProgress}%
                </p>
              </div>
            )}
            
            <div className="grid gap-3">
              <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={handleRestoreFromFile}>
                <CardContent className="p-4 flex items-center space-x-4">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <Upload className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold">Restaurar de Arquivo</h4>
                    <p className="text-sm text-muted-foreground">Selecionar arquivo de backup do computador</p>
                  </div>
                </CardContent>
              </Card>
              
              <Card 
                className={`transition-shadow ${hasActiveLicense ? 'cursor-pointer hover:shadow-md' : 'opacity-50 cursor-not-allowed'}`} 
                onClick={hasActiveLicense ? handleRestoreFromCloud : undefined}
              >
                <CardContent className="p-4 flex items-center space-x-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${hasActiveLicense ? 'bg-green-100' : 'bg-gray-100'}`}>
                    <Cloud className={`w-5 h-5 ${hasActiveLicense ? 'text-green-600' : 'text-gray-400'}`} />
                  </div>
                  <div className="flex-1">
                    <h4 className={`font-semibold ${hasActiveLicense ? '' : 'text-gray-500'}`}>Restaurar da Nuvem</h4>
                    <p className="text-sm text-muted-foreground">
                      {hasActiveLicense 
                        ? 'Baixar backup mais recente da nuvem'
                        : 'Requer licença ativa (faça login primeiro)'
                      }
                    </p>
                  </div>
                  <Badge variant={hasActiveLicense ? "default" : "secondary"}>
                    {hasActiveLicense ? 'Disponível' : 'Premium'}
                  </Badge>
                </CardContent>
              </Card>
            </div>
          </CardContent>
          
          <CardFooter>
            <Button variant="outline" onClick={handleSkipBackup} className="w-full" disabled={isLoading}>
              Começar do Zero
            </Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  // Complete Step
  if (currentStep === 'complete') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
        <Card className="w-[500px] shadow-lg">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-gradient-to-br from-green-600 to-emerald-600 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-3xl font-bold text-green-800">
              Tudo Pronto!
            </CardTitle>
            <CardDescription className="text-lg mt-2">
              {restoreProgress === 100 ? 
                'Backup restaurado! A aplicação será reiniciada em instantes...' :
                'O MMOSinal está configurado e pronto para uso'
              }
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-4">
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                {restoreProgress === 100 ? (
                  <>
                    <strong>Backup restaurado com sucesso!</strong> A aplicação será reiniciada automaticamente 
                    para carregar todos os dados restaurados.
                  </>
                ) : (
                  <>
                    <strong>Configuração concluída!</strong> Você pode agora começar a usar o MMOSinal para 
                    gerenciar os sinais da sua escola.
                  </>
                )}
              </AlertDescription>
            </Alert>
            
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg">
              <h4 className="font-semibold mb-2">Próximos Passos:</h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• Adicionar arquivos de música nas pastas apropriadas</li>
                <li>• Configurar horários de sinais automáticos</li>
                <li>• Testar o sistema de áudio</li>
                <li>• Explorar as funcionalidades premium</li>
              </ul>
            </div>
          </CardContent>
          
          <CardFooter>
            <Button onClick={handleFinish} className="w-full" size="lg">
              <Sparkles className="mr-2 h-4 w-4" />
              Começar a Usar o MMOSinal
            </Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  return null
}

export default WelcomePage