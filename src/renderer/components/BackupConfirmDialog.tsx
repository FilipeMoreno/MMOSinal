import React from 'react'
import { AlertTriangle, Download, Upload, Trash2 } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog'
import { Button } from './ui/button'
import { Card, CardContent } from './ui/card'

interface BackupConfirmDialogProps {
  open: boolean
  type: 'restore' | 'delete' | 'cleanup'
  title: string
  message: string
  detail?: string
  onConfirm: () => void
  onCancel: () => void
}

export function BackupConfirmDialog({ 
  open, 
  type, 
  title, 
  message, 
  detail, 
  onConfirm, 
  onCancel 
}: BackupConfirmDialogProps) {
  const getIcon = () => {
    switch (type) {
      case 'restore':
        return <Upload className="h-6 w-6 text-blue-600" />
      case 'delete':
        return <Trash2 className="h-6 w-6 text-red-600" />
      case 'cleanup':
        return <AlertTriangle className="h-6 w-6 text-orange-600" />
      default:
        return <AlertTriangle className="h-6 w-6 text-orange-600" />
    }
  }

  const getConfirmButtonText = () => {
    switch (type) {
      case 'restore':
        return 'Restaurar'
      case 'delete':
        return 'Excluir'
      case 'cleanup':
        return 'Limpar'
      default:
        return 'Confirmar'
    }
  }

  const getConfirmButtonColor = () => {
    switch (type) {
      case 'restore':
        return 'bg-blue-600 hover:bg-blue-700'
      case 'delete':
        return 'bg-red-600 hover:bg-red-700'
      case 'cleanup':
        return 'bg-orange-600 hover:bg-orange-700'
      default:
        return 'bg-orange-600 hover:bg-orange-700'
    }
  }

  return (
    <Dialog open={open} onOpenChange={onCancel}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {getIcon()}
            {title}
          </DialogTitle>
          <DialogDescription>
            {message}
          </DialogDescription>
        </DialogHeader>

        {detail && (
          <Card className="bg-muted/50">
            <CardContent className="p-4">
              <div className="text-sm">
                {detail.split('\n').map((line, index) => (
                  <div key={index} className="mb-1">
                    {line}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex gap-3 pt-4">
          <Button 
            variant="outline" 
            onClick={onCancel}
            className="flex-1"
          >
            Cancelar
          </Button>
          <Button 
            onClick={onConfirm}
            className={`flex-1 ${getConfirmButtonColor()}`}
          >
            {getConfirmButtonText()}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}