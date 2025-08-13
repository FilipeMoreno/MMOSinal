import React from 'react'
import { AlertTriangle, Shield } from 'lucide-react'
import { Button } from './ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog'
import { Badge } from './ui/badge'
import { useToast } from '../hooks/useToast'

interface EmergencyAction {
  id: string
  name: string
  description: string
  icon: React.ReactNode
  color: string
  priority: 'critical' | 'high' | 'medium'
}

const QUICK_EMERGENCY_ACTIONS: EmergencyAction[] = [
  {
    id: 'fire',
    name: 'Incêndio',
    description: 'Evacuação por incêndio',
    icon: '🔥',
    color: 'text-red-600',
    priority: 'critical'
  },
  {
    id: 'evacuation',
    name: 'Evacuação',
    description: 'Evacuação geral',
    icon: '🚨',
    color: 'text-orange-600',
    priority: 'critical'
  },
  {
    id: 'lockdown',
    name: 'Confinamento',
    description: 'Permanecer nas salas',
    icon: '🔒',
    color: 'text-purple-600',
    priority: 'critical'
  }
]

interface EmergencyButtonProps {
  onEmergencyActivated?: (type: string) => void
  onOpenFullMode?: () => void
  className?: string
}

export function EmergencyButton({ 
  onEmergencyActivated, 
  onOpenFullMode,
  className = "" 
}: EmergencyButtonProps) {
  const { toast } = useToast()
  const [isOpen, setIsOpen] = React.useState(false)
  const [confirmDialog, setConfirmDialog] = React.useState<EmergencyAction | null>(null)

  const handleQuickEmergency = async (action: EmergencyAction) => {
    try {
      // Stop any current audio
      if (window.electronAPI?.audio) {
        await window.electronAPI.audio.stop()
        await window.electronAPI.audio.setVolume(100)
      }

      // Try to play emergency audio
      if (window.electronAPI?.audio) {
        try {
          await window.electronAPI.audio.playFromFolder('emergencia')
        } catch (error) {
          console.warn('Emergency audio not found')
        }
      }

      // Log the emergency
      if (window.electronAPI?.database) {
        await window.electronAPI.database.logExecution({
          type: 'manual',
          song_played: `Emergency: ${action.name}`,
          triggered_by: 'quick_access',
          timestamp: new Date().toISOString(),
          details: `Quick emergency activated: ${action.description}`
        })
      }

      toast({
        title: "🚨 Emergência Ativada",
        description: `${action.name} - ${action.description}`,
        variant: action.priority === 'critical' ? 'destructive' : 'default',
      })

      onEmergencyActivated?.(action.id)
      setConfirmDialog(null)
      setIsOpen(false)

    } catch (error) {
      console.error('Error activating quick emergency:', error)
      toast({
        title: "Erro",
        description: "Erro ao ativar emergência",
        variant: "destructive",
      })
    }
  }

  return (
    <>
      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="destructive"
            size="lg"
            className={`relative animate-pulse hover:animate-none ${className}`}
          >
            <AlertTriangle className="h-5 w-5 mr-2" />
            EMERGÊNCIA
            <Badge className="absolute -top-1 -right-1 px-1 text-xs bg-red-600 text-white">
              SOS
            </Badge>
          </Button>
        </DropdownMenuTrigger>
        
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="h-4 w-4" />
            Emergências Rápidas
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          
          {QUICK_EMERGENCY_ACTIONS.map((action) => (
            <DropdownMenuItem
              key={action.id}
              onClick={() => setConfirmDialog(action)}
              className="flex items-center gap-3 py-3 cursor-pointer hover:bg-red-50"
            >
              <span className="text-lg">{action.icon}</span>
              <div className="flex-1">
                <div className={`font-semibold text-sm ${action.color}`}>
                  {action.name}
                </div>
                <div className="text-xs text-muted-foreground">
                  {action.description}
                </div>
              </div>
              <Badge 
                variant={action.priority === 'critical' ? 'destructive' : 'secondary'}
                className="text-xs"
              >
                {action.priority.toUpperCase()}
              </Badge>
            </DropdownMenuItem>
          ))}
          
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => {
              setIsOpen(false)
              onOpenFullMode?.()
            }}
            className="flex items-center gap-2 py-2 text-blue-600 hover:bg-blue-50"
          >
            <Shield className="h-4 w-4" />
            <span className="font-medium">Modo Emergência Completo</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Confirmation Dialog */}
      <Dialog 
        open={!!confirmDialog} 
        onOpenChange={(open) => !open && setConfirmDialog(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Confirmar Emergência
            </DialogTitle>
            <DialogDescription>
              Confirme a ativação da emergência. Esta ação irá:
            </DialogDescription>
          </DialogHeader>
          
          {confirmDialog && (
            <>
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">{confirmDialog.icon}</span>
                  <div>
                    <h4 className={`font-semibold ${confirmDialog.color}`}>
                      {confirmDialog.name}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      {confirmDialog.description}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <ul className="text-sm space-y-1 text-yellow-800">
                  <li>• Interromper qualquer áudio em reprodução</li>
                  <li>• Definir volume para máximo (100%)</li>
                  <li>• Tocar sirene/aviso de emergência</li>
                  <li>• Registrar no log do sistema</li>
                </ul>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setConfirmDialog(null)}
                >
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => handleQuickEmergency(confirmDialog)}
                >
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  Confirmar
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}