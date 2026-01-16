import React from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { CheckCircle, Shield } from 'lucide-react'
import { LicenseStatus } from '../../shared/types'

interface LicenseActivationDialogProps {
  open: boolean
  onClose: () => void
  licenseStatus: LicenseStatus | null
  onStartTrial: () => Promise<void>
  onActivateLicense: () => Promise<void>
  isLoading?: boolean
  error?: string
}

export function LicenseActivationDialog({
  open,
  onClose,
  licenseStatus,
  onStartTrial,
  onActivateLicense,
  isLoading = false,
  error
}: LicenseActivationDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            MMOSinal - Versão Livre
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Sistema Completo</CardTitle>
            </CardHeader>
            
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  Todas as funcionalidades disponíveis
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  Sistema de agendamentos
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  Controles manuais
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  Sem limitações
                </div>
              </div>
            </CardContent>
          </Card>

          <Button onClick={onClose} className="w-full">
            Continuar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}