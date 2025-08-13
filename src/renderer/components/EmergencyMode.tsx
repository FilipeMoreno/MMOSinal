import React from 'react'
import {
  AlertTriangle,
  Volume2,
  VolumeX,
  Play,
  Square,
  Users,
  Car,
  Flame,
  Shield,
  Zap,
  ChevronRight,
  Clock,
  Megaphone,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { useEmergencyState } from '../hooks/useEmergencyState'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { Alert, AlertDescription } from './ui/alert'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from './ui/dialog'
import { useToast } from '../hooks/useToast'

interface EmergencyType {
  id: string
  name: string
  description: string
  icon: React.ReactNode
  color: string
  bgColor: string
  audioFile?: string
  priority: 'low' | 'medium' | 'high' | 'critical'
  requiresConfirmation: boolean
}

interface EmergencyState {
  isActive: boolean
  activeType: EmergencyType | null
  startTime: Date | null
  duration: number // seconds
  volume: number
}

const EMERGENCY_TYPES: EmergencyType[] = [
  {
    id: 'fire',
    name: 'Incêndio',
    description: 'Evacuação imediata por incêndio',
    icon: <Flame className="h-6 w-6" />,
    color: 'text-red-600',
    bgColor: 'bg-red-50 border-red-200',
    audioFile: 'fire_alarm.mp3',
    priority: 'critical',
    requiresConfirmation: true
  },
  {
    id: 'evacuation',
    name: 'Evacuação Geral',
    description: 'Evacuação completa do prédio',
    icon: <Users className="h-6 w-6" />,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50 border-orange-200',
    audioFile: 'evacuation_alarm.mp3',
    priority: 'critical',
    requiresConfirmation: true
  },
  {
    id: 'lockdown',
    name: 'Confinamento',
    description: 'Permanecer nas salas com portas trancadas',
    icon: <Shield className="h-6 w-6" />,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50 border-purple-200',
    audioFile: 'lockdown_alarm.mp3',
    priority: 'critical',
    requiresConfirmation: true
  }
]

export function EmergencyMode() {
  const { toast } = useToast()
  const { emergencyState, activateEmergency, deactivateEmergency } = useEmergencyState()
  
  const [selectedType, setSelectedType] = React.useState<EmergencyType | null>(null)
  const [confirmDialog, setConfirmDialog] = React.useState(false)
  const [isPlaying, setIsPlaying] = React.useState(false)


  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const handleEmergencySelect = (type: EmergencyType) => {
    if (emergencyState.isActive) {
      toast({
        title: "Emergência Ativa",
        description: "Finalize a emergência atual antes de iniciar outra",
        variant: "destructive",
      })
      return
    }

    setSelectedType(type)
    
    if (type.requiresConfirmation) {
      setConfirmDialog(true)
    } else {
      handleActivateEmergency(type)
    }
  }

  const handleActivateEmergency = async (type: EmergencyType) => {
    try {
      setConfirmDialog(false)
      
      // Stop any current audio
      if (window.electronAPI?.audio) {
        await window.electronAPI.audio.stop()
      }

      // Set maximum volume for emergency
      if (window.electronAPI?.audio) {
        await window.electronAPI.audio.setVolume(100)
      }

      // Play emergency audio if available
      if (type.audioFile && window.electronAPI?.audio) {
        try {
          // Try to play from emergencia folder first
          await window.electronAPI.audio.playFromFolder('emergencia')
          setIsPlaying(true)
        } catch (error) {
          console.warn('Emergency audio not found, using system alert')
          // Fallback to system beep or notification
        }
      }

      // Activate emergency state using hook
      activateEmergency({
        id: type.id,
        name: type.name,
        description: type.description,
        color: type.color
      })

      // Log emergency activation
      if (window.electronAPI?.database) {
        await window.electronAPI.database.logExecution({
          type: 'manual',
          song_played: `Emergency: ${type.name}`,
          triggered_by: 'manual',
          timestamp: new Date().toISOString(),
          details: `Emergency activated: ${type.description}`
        })
      }

      toast({
        title: "Emergência Ativada",
        description: `${type.name} - ${type.description}`,
        variant: type.priority === 'critical' ? 'destructive' : 'default',
      })

    } catch (error) {
      console.error('Error activating emergency:', error)
      toast({
        title: "Erro",
        description: "Erro ao ativar modo de emergência",
        variant: "destructive",
      })
    }
  }

  const handleDeactivateEmergency = async () => {
    try {
      // Stop emergency audio
      if (window.electronAPI?.audio && isPlaying) {
        await window.electronAPI.audio.stop()
        setIsPlaying(false)
      }

      // Log emergency deactivation
      if (window.electronAPI?.database && emergencyState.activeType) {
        await window.electronAPI.database.logExecution({
          type: 'manual',
          song_played: `Emergency: ${emergencyState.activeType.name} - FINALIZADA`,
          triggered_by: 'manual',
          timestamp: new Date().toISOString(),
          details: `Emergency deactivated after ${formatDuration(emergencyState.duration)}`
        })
      }

      // Deactivate emergency using hook
      deactivateEmergency()

      toast({
        title: "Emergência Finalizada",
        description: `Duração: ${formatDuration(emergencyState.duration)}`,
        variant: "default",
      })

    } catch (error) {
      console.error('Error deactivating emergency:', error)
      toast({
        title: "Erro",
        description: "Erro ao finalizar modo de emergência",
        variant: "destructive",
      })
    }
  }

  const toggleAudio = async () => {
    try {
      if (window.electronAPI?.audio) {
        if (isPlaying) {
          await window.electronAPI.audio.pause()
          setIsPlaying(false)
        } else {
          await window.electronAPI.audio.resume()
          setIsPlaying(true)
        }
      }
    } catch (error) {
      console.error('Error toggling emergency audio:', error)
    }
  }

  return (
    <div className="space-y-6">
      {/* Active Emergency Status */}
      {emergencyState.isActive && emergencyState.activeType && (
        <Alert className={`${emergencyState.activeType.bgColor} animate-pulse`}>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <div className="flex items-center justify-between mb-2">
              <span className={`font-bold ${emergencyState.activeType.color}`}>
                🚨 EMERGÊNCIA ATIVA: {emergencyState.activeType.name.toUpperCase()}
              </span>
              <Badge variant="destructive" className="animate-pulse">
                {formatDuration(emergencyState.duration)}
              </Badge>
            </div>
            </AlertDescription>
          <AlertDescription className="mt-2">
            <div className="flex items-center justify-between">
              <span>{emergencyState.activeType.description}</span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={toggleAudio}
                  className="h-6"
                >
                  {isPlaying ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleDeactivateEmergency}
                  className="h-6"
                >
                  Finalizar Emergência
                </Button>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Emergency Types Grid */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            Modo de Emergência
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {EMERGENCY_TYPES.map((type) => (
              <Card 
                key={type.id}
                className={`cursor-pointer transition-all hover:shadow-lg ${
                  type.bgColor
                } ${
                  emergencyState.isActive ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'
                }`}
                onClick={() => !emergencyState.isActive && handleEmergencySelect(type)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className={`flex-shrink-0 ${type.color}`}>
                      {type.icon}
                    </div>
                    <Badge 
                      variant={
                        type.priority === 'critical' ? 'destructive' : 
                        type.priority === 'high' ? 'secondary' : 'default'
                      }
                      className="text-xs"
                    >
                      {type.priority.toUpperCase()}
                    </Badge>
                  </div>
                  
                  <h3 className={`font-semibold text-sm mb-1 ${type.color}`}>
                    {type.name}
                  </h3>
                  
                  <p className="text-xs text-muted-foreground mb-3">
                    {type.description}
                  </p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      {type.requiresConfirmation ? (
                        <>
                          <Shield className="h-3 w-3" />
                          <span>Requer confirmação</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-3 w-3" />
                          <span>Ativação direta</span>
                        </>
                      )}
                    </div>
                    <ChevronRight className={`h-4 w-4 ${type.color}`} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-blue-600" />
            Instruções de Uso
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold text-sm mb-2">Emergências Críticas</h4>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• Requerem confirmação dupla antes da ativação</li>
                <li>• Volume máximo automaticamente aplicado</li>
                <li>• Interrompem qualquer áudio em reprodução</li>
                <li>• Registro completo no log do sistema</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-sm mb-2">Procedimento de Uso</h4>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• Clique no tipo de emergência apropriado</li>
                <li>• Confirme a ativação se solicitado</li>
                <li>• Monitore o tempo ativo na barra superior</li>
                <li>• Finalize quando a situação estiver resolvida</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialog} onOpenChange={setConfirmDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Confirmar Ativação de Emergência
            </DialogTitle>
            <DialogDescription>
              Tem certeza que deseja ativar o modo de emergência?
            </DialogDescription>
          </DialogHeader>
          
          {selectedType && (
            <div className={`p-4 rounded-lg ${selectedType.bgColor}`}>
              <div className="flex items-center gap-3 mb-2">
                <div className={selectedType.color}>
                  {selectedType.icon}
                </div>
                <div>
                  <h4 className={`font-semibold ${selectedType.color}`}>
                    {selectedType.name}
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    {selectedType.description}
                  </p>
                </div>
              </div>
            </div>
          )}

          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Esta ação irá:
              <ul className="mt-2 text-sm space-y-1">
                <li>• Interromper qualquer áudio em reprodução</li>
                <li>• Definir volume para máximo (100%)</li>
                <li>• Tocar sirene/aviso de emergência</li>
                <li>• Registrar a ativação no log do sistema</li>
              </ul>
            </AlertDescription>
          </Alert>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDialog(false)}
            >
              <XCircle className="h-4 w-4 mr-2" />
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => selectedType && handleActivateEmergency(selectedType)}
            >
              <AlertTriangle className="h-4 w-4 mr-2" />
              Confirmar Emergência
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}