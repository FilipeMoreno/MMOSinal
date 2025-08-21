import React from 'react'
import { AlertTriangle, Shield, RotateCcw } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog'

interface LicenseTamperingAlertProps {
  isOpen: boolean
  onClose: () => void
  details: {
    eventType: string
    previousStatus?: string
    currentStatus?: string
    timestamp: string
  }
}

export function LicenseTamperingAlert({ 
  isOpen, 
  onClose, 
  details 
}: LicenseTamperingAlertProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-full">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <div>
              <AlertDialogTitle className="text-red-800">
                Violação de Segurança Detectada
              </AlertDialogTitle>
            </div>
          </div>
        </AlertDialogHeader>
        
        <AlertDialogDescription asChild>
          <div className="space-y-4">
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-start gap-2">
                <Shield className="h-4 w-4 text-red-600 mt-0.5" />
                <div className="text-sm text-red-800">
                  <div className="font-medium mb-2">
                    O arquivo de licença foi modificado externamente
                  </div>
                  <div className="space-y-1 text-xs">
                    <div><strong>Evento:</strong> {details.eventType}</div>
                    <div><strong>Horário:</strong> {new Date(details.timestamp).toLocaleString('pt-BR')}</div>
                    {details.previousStatus && (
                      <div><strong>Status Anterior:</strong> {details.previousStatus}</div>
                    )}
                    {details.currentStatus && (
                      <div><strong>Status Atual:</strong> {details.currentStatus}</div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-medium text-gray-900">Ações Tomadas:</h4>
              <ul className="text-sm text-gray-700 space-y-1 ml-4 list-disc">
                <li>Arquivo de licença foi revalidado</li>
                <li>Integridade da licença foi verificada</li>
                <li>Violação foi registada no sistema</li>
                <li>Licença foi resetada por segurança</li>
              </ul>
            </div>

            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-start gap-2">
                <RotateCcw className="h-4 w-4 text-yellow-600 mt-0.5" />
                <div className="text-sm text-yellow-800">
                  <div className="font-medium">Próximos Passos</div>
                  <div className="mt-1">
                    Será necessário reativar a licença ou iniciar um novo período de avaliação.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </AlertDialogDescription>
        
        <AlertDialogFooter>
          <AlertDialogAction onClick={onClose}>
            Entendi
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}