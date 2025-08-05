import React from 'react'
import { Settings, Volume2, Info, Sun, Moon, AlertTriangle, RotateCcw, Clock, RefreshCw } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Slider } from './ui/slider'
import { Switch } from './ui/switch'
import { Label } from './ui/label'
import { useConfirmDialog } from '../hooks/useConfirmDialog'
import { useToast } from '../hooks/useToast'
import { useSyncedTime } from '../hooks/useSyncedTime'

interface SettingsManagerProps {
  onThemeChange?: () => void
  currentTheme?: 'light' | 'dark'
}

export function SettingsManager({ onThemeChange, currentTheme = 'light' }: SettingsManagerProps) {
  const { toast } = useToast()
  const { confirm } = useConfirmDialog()
  const { syncStatus, timeDifference, forceSync } = useSyncedTime()
  const [settings, setSettings] = React.useState({
    volume: 80,
    autoStart: true,
    startWithWindows: false,
    showScheduleSeeker: true,
    randomMode: false,
    minimizeToTray: true
  })
  const [scheduleCount, setScheduleCount] = React.useState({ total: 0, active: 0 })
  const [appVersion, setAppVersion] = React.useState('1.0.0')
  const [isResetting, setIsResetting] = React.useState(false)
  const [isSyncing, setIsSyncing] = React.useState(false)

  const loadSettings = async () => {
    if (!window.electronAPI?.database) return

    try {
      const allSettings = await window.electronAPI.database.getAllSettings()
      
      // Check actual auto-launch status from system
      let actualAutoLaunch = false
      try {
        if (window.electronAPI?.app?.getAutoLaunch) {
          const autoLaunchResult = await window.electronAPI.app.getAutoLaunch()
          actualAutoLaunch = autoLaunchResult.success && autoLaunchResult.enabled
        }
      } catch (error) {
        console.error('Error getting auto-launch status:', error)
      }
      
      const loadedSettings = {
        volume: parseInt(allSettings.volume || '80'),
        autoStart: allSettings.auto_start === '1',
        startWithWindows: actualAutoLaunch,
        showScheduleSeeker: allSettings.show_schedule_seeker === undefined ? true : allSettings.show_schedule_seeker === '1',
        randomMode: allSettings.random_mode === '1',
        minimizeToTray: allSettings.minimize_to_tray === undefined ? true : allSettings.minimize_to_tray === '1'
      }
      
      setSettings(loadedSettings)
    } catch (error) {
      console.error('Error loading settings:', error)
    }
  }

  const loadScheduleCount = async () => {
    if (!window.electronAPI?.scheduler) return

    try {
      const count = await window.electronAPI.scheduler.getScheduleCount()
      setScheduleCount(count)
    } catch (error) {
      console.error('Error loading schedule count:', error)
    }
  }

  const loadAppVersion = async () => {
    if (!window.electronAPI?.getAppVersion) return

    try {
      const version = await window.electronAPI.getAppVersion()
      setAppVersion(version)
    } catch (error) {
      console.error('Error loading app version:', error)
    }
  }

  const handleVolumeChange = async (value: number[]) => {
    const volume = value[0]
    
    try {
      if (window.electronAPI?.database) {
        await window.electronAPI.database.setSetting('volume', volume.toString())
      }
      
      if (window.electronAPI?.audio) {
        await window.electronAPI.audio.setVolume(volume)
      }
      
      setSettings(prev => ({ ...prev, volume }))
    } catch (error) {
      console.error('Error setting volume:', error)
    }
  }

  const handleAutoStartChange = async (checked: boolean) => {
    try {
      if (window.electronAPI?.database) {
        await window.electronAPI.database.setSetting('auto_start', checked ? '1' : '0')
      }
      
      // Ativa/desativa os agendamentos em tempo real
      if (window.electronAPI?.scheduler?.setAutoStart) {
        await window.electronAPI.scheduler.setAutoStart(checked)
      }
      
      setSettings(prev => ({ ...prev, autoStart: checked }))
      
      // Recarrega a contagem de agendamentos
      await loadScheduleCount()
      
      toast({
        title: checked ? "Agendamentos Ativados" : "Agendamentos Desativados",
        description: checked 
          ? "Os agendamentos estão ativos e serão executados automaticamente" 
          : "Os agendamentos foram pausados e não serão executados",
        variant: "success",
      })
    } catch (error) {
      console.error('Error setting auto start:', error)
      toast({
        title: "Erro",
        description: "Erro ao alterar configuração de agendamentos",
        variant: "destructive",
      })
    }
  }

  const handleStartWithWindowsChange = async (checked: boolean) => {
    try {
      if (window.electronAPI?.app?.setAutoLaunch) {
        const result = await window.electronAPI.app.setAutoLaunch(checked)
        
        if (result.success) {
          // Update database setting
          if (window.electronAPI?.database) {
            await window.electronAPI.database.setSetting('start_with_windows', checked ? '1' : '0')
          }
          
          setSettings(prev => ({ ...prev, startWithWindows: checked }))
          
          toast({
            title: checked ? "Inicialização Automática Ativada" : "Inicialização Automática Desativada",
            description: checked 
              ? "O MMOSinal será iniciado automaticamente com o Windows" 
              : "O MMOSinal não será mais iniciado automaticamente com o Windows",
            variant: "success",
          })
        } else {
          console.error('Auto-launch error:', result.error)
          toast({
            title: "Erro na Configuração",
            description: result.error || "Erro ao configurar inicialização automática",
            variant: "destructive",
          })
        }
      } else {
        toast({
          title: "Funcionalidade Indisponível",
          description: "Inicialização automática não está disponível nesta plataforma",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error setting start with Windows:', error)
      toast({
        title: "Erro",
        description: "Erro ao configurar inicialização automática",
        variant: "destructive",
      })
    }
  }

  const handleShowScheduleSeekerChange = async (checked: boolean) => {
    try {
      if (window.electronAPI?.database) {
        await window.electronAPI.database.setSetting('show_schedule_seeker', checked ? '1' : '0')
        // Setting saved successfully
      }
      
      setSettings(prev => ({ ...prev, showScheduleSeeker: checked }))
      
      toast({
        title: checked ? "Controles Durante Agendamentos Ativados" : "Controles Durante Agendamentos Desativados",
        description: checked 
          ? "Controles de áudio serão exibidos durante sinais agendados" 
          : "Controles de áudio não serão exibidos durante sinais agendados",
        variant: "success",
      })
    } catch (error) {
      console.error('Error setting show schedule seeker:', error)
      toast({
        title: "Erro",
        description: "Erro ao alterar configuração de controles",
        variant: "destructive",
      })
    }
  }

  const handleRandomModeChange = async (checked: boolean) => {
    try {
      if (window.electronAPI?.database) {
        await window.electronAPI.database.setSetting('random_mode', checked ? '1' : '0')
      }
      
      setSettings(prev => ({ ...prev, randomMode: checked }))
      
      toast({
        title: checked ? "Modo Aleatório Ativado" : "Modo Aleatório Desativado",
        description: checked 
          ? "A próxima música será escolhida aleatoriamente" 
          : "A próxima música seguirá ordem sequencial",
        variant: "success",
      })
    } catch (error) {
      console.error('Error setting random mode:', error)
      toast({
        title: "Erro",
        description: "Erro ao alterar modo aleatório",
        variant: "destructive",
      })
    }
  }

  const handleMinimizeToTrayChange = async (checked: boolean) => {
    try {
      if (window.electronAPI?.database) {
        await window.electronAPI.database.setSetting('minimize_to_tray', checked ? '1' : '0')
        // Setting saved successfully
      }
      
      setSettings(prev => ({ ...prev, minimizeToTray: checked }))
      
      toast({
        title: checked ? "Minimizar para Bandeja Ativado" : "Minimizar para Bandeja Desativado",
        description: checked 
          ? "O aplicativo será minimizado para a bandeja ao fechar" 
          : "O aplicativo será fechado completamente ao fechar a janela",
        variant: "success",
      })
    } catch (error) {
      console.error('Error setting minimize to tray:', error)
      toast({
        title: "Erro",
        description: "Erro ao alterar configuração de bandeja",
        variant: "destructive",
      })
    }
  }

  const handleResetProgram = async () => {
    const confirmed = await confirm({
      title: 'Resetar Programa',
      description: 'Esta ação irá resetar completamente o programa para as configurações de fábrica. Todos os agendamentos, músicas carregadas, configurações e logs de execução serão apagados. Esta operação não pode ser desfeita.',
      confirmText: 'Resetar Programa',
      cancelText: 'Cancelar',
      variant: 'destructive'
    })

    if (!confirmed) return

    try {
      setIsResetting(true)
      
      // Call reset function in main process
      if (window.electronAPI?.app?.resetProgram) {
        const result = await window.electronAPI.app.resetProgram()
        
        if (result.success) {
          toast({
            title: "Programa Resetado",
            description: "O programa foi resetado com sucesso. O aplicativo será reiniciado.",
            variant: "success",
          })
          
          // Restart the app after a short delay
          setTimeout(() => {
            if (window.electronAPI?.app?.restart) {
              window.electronAPI.app.restart()
            }
          }, 2000)
        } else {
          toast({
            title: "Erro no Reset",
            description: result.error || "Erro ao resetar o programa",
            variant: "destructive",
          })
        }
      }
    } catch (error) {
      console.error('Error resetting program:', error)
      toast({
        title: "Erro no Reset",
        description: "Erro inesperado ao resetar o programa",
        variant: "destructive",
      })
    } finally {
      setIsResetting(false)
    }
  }

  const handleForceTimeSync = async () => {
    try {
      setIsSyncing(true)
      
      const success = await forceSync()
      
      if (success) {
        toast({
          title: "Horário Sincronizado",
          description: "O horário foi sincronizado com sucesso com os servidores online.",
          variant: "success",
        })
      } else {
        toast({
          title: "Erro na Sincronização",
          description: "Não foi possível sincronizar o horário. Verifique sua conexão com a internet.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error syncing time:', error)
      toast({
        title: "Erro na Sincronização",
        description: "Erro inesperado durante a sincronização do horário.",
        variant: "destructive",
      })
    } finally {
      setIsSyncing(false)
    }
  }


  React.useEffect(() => {
    loadSettings()
    loadScheduleCount()
    loadAppVersion()
  }, [])

  return (
    <div className="space-y-6">
      {/* Configurações de Áudio */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Volume2 className="h-5 w-5" />
            Configurações de Áudio
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Volume Padrão: {settings.volume}%</Label>
            <Slider
              value={[settings.volume]}
              onValueChange={handleVolumeChange}
              max={100}
              step={1}
              className="w-full"
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <Label>Mostrar controle durante agendamentos</Label>
              <p className="text-sm text-muted-foreground">
                Exibir seeker e controles de áudio quando um sinal agendado estiver tocando
              </p>
            </div>
            <Switch
              checked={settings.showScheduleSeeker}
              onCheckedChange={handleShowScheduleSeekerChange}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <Label>Modo Aleatório</Label>
              <p className="text-sm text-muted-foreground">
                Escolher próxima música aleatoriamente ao navegar ou quando uma música termina
              </p>
            </div>
            <Switch
              checked={settings.randomMode}
              onCheckedChange={handleRandomModeChange}
            />
          </div>
        </CardContent>
      </Card>

      {/* Configurações do Sistema */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Sistema
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Iniciar automaticamente</Label>
              <p className="text-sm text-muted-foreground">
                Ativar agendamentos ao iniciar o aplicativo
              </p>
            </div>
            <Switch
              checked={settings.autoStart}
              onCheckedChange={handleAutoStartChange}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <Label>Iniciar com o Windows</Label>
              <p className="text-sm text-muted-foreground">
                Executar o MMOSinal automaticamente ao ligar o computador
              </p>
            </div>
            <Switch
              checked={settings.startWithWindows}
              onCheckedChange={handleStartWithWindowsChange}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <Label>Minimizar para bandeja</Label>
              <p className="text-sm text-muted-foreground">
                Ao fechar a janela, mantém o aplicativo rodando na bandeja do sistema
              </p>
            </div>
            <Switch
              checked={settings.minimizeToTray}
              onCheckedChange={handleMinimizeToTrayChange}
            />
          </div>
        </CardContent>
      </Card>

      {/* Configurações de Horário */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Sincronização de Horário
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <Label>Status da Sincronização</Label>
                <p className="text-sm text-muted-foreground">
                  {syncStatus?.isSynced ? 
                    `Sincronizado com offset de ${Math.abs(syncStatus.offsetMinutes)} minutos` :
                    syncStatus?.isOnline ? 
                      'Sincronizando...' : 
                      'Usando horário do sistema'
                  }
                </p>
              </div>
              <div className="flex items-center gap-2">
                {syncStatus?.isSynced ? (
                  <div className="h-3 w-3 bg-green-500 rounded-full" />
                ) : syncStatus?.isOnline ? (
                  <div className="h-3 w-3 bg-yellow-500 rounded-full animate-pulse" />
                ) : (
                  <div className="h-3 w-3 bg-gray-400 rounded-full" />
                )}
              </div>
            </div>

            {timeDifference?.hasDifference && (
              <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-orange-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-orange-800">
                      Diferença de Horário Detectada
                    </p>
                    <p className="text-xs text-orange-700">
                      O horário do sistema está {timeDifference.differenceMinutes} minutos 
                      {timeDifference.differenceMinutes > 0 ? ' adiantado' : ' atrasado'} 
                      em relação ao horário oficial.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <div>
                <Label>Sincronizar Agora</Label>
                <p className="text-sm text-muted-foreground">
                  Forçar sincronização com servidores de tempo online
                </p>
              </div>
              <Button
                variant="outline"
                onClick={handleForceTimeSync}
                disabled={isSyncing}
                className="flex items-center gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? 'Sincronizando...' : 'Sincronizar'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Configurações de Aparência */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {currentTheme === 'light' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            Aparência
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Tema Escuro</Label>
              <p className="text-sm text-muted-foreground">
                Alternar entre tema claro e escuro
              </p>
            </div>
            <Button
              variant="outline"
              onClick={onThemeChange}
              className="flex items-center gap-2"
            >
              {currentTheme === 'light' ? (
                <>
                  <Moon className="h-4 w-4" />
                  Escuro
                </>
              ) : (
                <>
                  <Sun className="h-4 w-4" />
                  Claro
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Zona Perigosa */}
      <Card className="border-red-200 bg-red-50/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-800">
            <AlertTriangle className="h-5 w-5" />
            Zona Perigosa
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-red-800">Resetar Programa</Label>
              <p className="text-sm text-red-600">
                Remove todos os dados e restaura as configurações padrão
              </p>
            </div>
            <Button
              variant="destructive"
              onClick={handleResetProgram}
              disabled={isResetting}
              className="flex items-center gap-2"
            >
              <RotateCcw className={`h-4 w-4 ${isResetting ? 'animate-spin' : ''}`} />
              {isResetting ? 'Resetando...' : 'Resetar'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Informações do Sistema */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5" />
            Informações
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-medium">Versão do Aplicativo</p>
              <p className="text-muted-foreground">{appVersion}</p>
            </div>
            <div>
              <p className="font-medium">Agendamentos</p>
              <p className="text-muted-foreground">
                {scheduleCount.active} ativos de {scheduleCount.total} total
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

    </div>
  )
}