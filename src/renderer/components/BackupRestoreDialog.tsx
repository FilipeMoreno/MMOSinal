import React from 'react'
import { Upload, AlertTriangle, Calendar, FileText, HardDrive } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog'
import { Button } from './ui/button'
import { Card, CardContent } from './ui/card'

interface BackupMetadata {
  version: string
  created_at: string
  app_version: string
  hash: string
  file_count: number
  database_size: number
}

interface BackupRestoreDialogProps {
  open: boolean
  backupName: string
  metadata?: BackupMetadata
  onConfirm: () => void
  onCancel: () => void
}

export function BackupRestoreDialog({ 
  open, 
  backupName,
  metadata,
  onConfirm, 
  onCancel 
}: BackupRestoreDialogProps) {
  const formatDate = (dateString: string): string => {
    return new Intl.DateTimeFormat('pt-BR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(dateString))
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <Dialog open={open} onOpenChange={onCancel}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-blue-600" />
            Confirmar Restauração
          </DialogTitle>
          <DialogDescription>
            Esta operação irá substituir todos os dados atuais. Deseja continuar?
          </DialogDescription>
        </DialogHeader>

        {/* Warning Alert */}
        <Card className="bg-orange-50 border-orange-200">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-orange-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-orange-800 mb-1">
                  Atenção: Operação Irreversível
                </p>
                <p className="text-orange-700">
                  Todos os dados atuais (banco de dados, músicas e configurações) serão substituídos 
                  pelo conteúdo do backup selecionado.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Backup Information */}
        {metadata && (
          <Card>
            <CardContent className="p-4 space-y-3">
              <h4 className="font-medium text-sm">Informações do Backup:</h4>
              
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Criado em:</span>
                  <span className="font-medium">{formatDate(metadata.created_at)}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Versão:</span>
                  <span className="font-medium">{metadata.app_version}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <HardDrive className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Arquivos:</span>
                  <span className="font-medium">{metadata.file_count} arquivos</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <HardDrive className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Tamanho do banco:</span>
                  <span className="font-medium">{formatFileSize(metadata.database_size)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* File Path */}
        <div className="text-xs text-muted-foreground">
          <p className="mb-1">Arquivo:</p>
          <p className="break-all bg-muted p-2 rounded text-xs">
            {backupName}
          </p>
        </div>

        <div className="flex gap-3 pt-4 border-t">
          <Button 
            variant="outline" 
            onClick={onCancel}
            className="flex-1"
          >
            Cancelar
          </Button>
          <Button 
            onClick={onConfirm}
            className="flex-1 bg-blue-600 hover:bg-blue-700"
          >
            <Upload className="h-4 w-4 mr-2" />
            Restaurar Backup
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}