import React from 'react'
import { Download, RefreshCw, Loader, AlertCircle, CheckCircle, Info, X } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog'
import { Button } from './ui/button'
import { Card, CardContent } from './ui/card'

interface UpdateDialogProps {
  open: boolean
  type: 'downloaded' | 'checking' | 'releaseNotes' | 'error' | 'available' | 'downloading'
  title?: string
  message?: string
  detail?: string
  progress?: number
  version?: string
  onClose: () => void
  onRestartNow?: () => void
  onRestartLater?: () => void
  onDownload?: () => void
  onCancel?: () => void
}

export function UpdateDialog({
  open,
  type,
  title,
  message,
  detail,
  progress,
  version,
  onClose,
  onRestartNow,
  onRestartLater,
  onDownload,
  onCancel
}: UpdateDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        {/* Downloaded Update Dialog */}
        {type === 'downloaded' && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                {title || 'Atualização Baixada'}
              </DialogTitle>
              <DialogDescription>
                {message || 'Uma nova versão foi baixada. Deseja reiniciar o aplicativo agora para aplicar a atualização?'}
              </DialogDescription>
            </DialogHeader>

            <Card className="bg-green-50 border-green-200">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 p-2 bg-green-100 rounded-full">
                    <RefreshCw className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-green-800 font-medium mb-1">
                      Pronto para atualizar
                    </p>
                    <p className="text-xs text-green-700">
                      {detail || 'O aplicativo será fechado e reaberto automaticamente com a nova versão.'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={onRestartLater}
                className="flex-1"
              >
                Reiniciar Depois
              </Button>
              <Button
                onClick={onRestartNow}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Reiniciar Agora
              </Button>
            </div>
          </>
        )}

        {/* Checking for Updates Dialog */}
        {type === 'checking' && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Loader className="h-5 w-5 animate-spin text-blue-600" />
                {title || 'Verificando Atualizações...'}
              </DialogTitle>
              <DialogDescription>
                {message || 'Por favor, aguarde enquanto verificamos por novas versões do aplicativo.'}
              </DialogDescription>
            </DialogHeader>

            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-center py-4">
                  <div className="flex items-center gap-3">
                    <Loader className="h-6 w-6 animate-spin text-blue-600" />
                    <span className="text-sm text-blue-700">Consultando servidor...</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end pt-4">
              <Button variant="outline" onClick={onClose}>
                Cancelar
              </Button>
            </div>
          </>
        )}

        {/* Update Available Dialog */}
        {type === 'available' && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Info className="h-5 w-5 text-orange-600" />
                {title || `Nova Versão Disponível${version ? ` - v${version}` : ''}`}
              </DialogTitle>
              <DialogDescription>
                {message || 'Uma nova versão do aplicativo está disponível para download.'}
              </DialogDescription>
            </DialogHeader>

            <Card className="bg-orange-50 border-orange-200">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 p-2 bg-orange-100 rounded-full">
                    <Download className="h-4 w-4 text-orange-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-orange-800 font-medium mb-1">
                      Atualização Disponível
                    </p>
                    <p className="text-xs text-orange-700">
                      {detail || 'Baixe a nova versão para acessar as últimas funcionalidades e correções.'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={onClose}
                className="flex-1"
              >
                Depois
              </Button>
              <Button
                onClick={onDownload}
                className="flex-1 bg-orange-600 hover:bg-orange-700"
              >
                <Download className="h-4 w-4 mr-2" />
                Baixar Agora
              </Button>
            </div>
          </>
        )}

        {/* Downloading Update Dialog */}
        {type === 'downloading' && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Download className="h-5 w-5 text-blue-600" />
                {title || 'Baixando Atualização...'}
              </DialogTitle>
              <DialogDescription>
                {message || 'A nova versão está sendo baixada. Por favor, aguarde.'}
              </DialogDescription>
            </DialogHeader>

            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-blue-700">Progresso do Download</span>
                    <span className="text-blue-700 font-medium">{progress || 0}%</span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${progress || 0}%` }}
                    />
                  </div>
                  <p className="text-xs text-blue-600 text-center">
                    {detail || 'Não feche o aplicativo durante o download.'}
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end pt-4">
              <Button
                variant="outline"
                onClick={onCancel}
                className="flex items-center gap-2"
              >
                <X className="h-4 w-4" />
                Cancelar
              </Button>
            </div>
          </>
        )}

        {/* Error Dialog */}
        {type === 'error' && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-600" />
                {title || 'Erro na Atualização'}
              </DialogTitle>
              <DialogDescription>
                {message || 'Ocorreu um erro durante o processo de atualização.'}
              </DialogDescription>
            </DialogHeader>

            <Card className="bg-red-50 border-red-200">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 p-2 bg-red-100 rounded-full">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-red-800 font-medium mb-1">
                      Falha na Atualização
                    </p>
                    <p className="text-xs text-red-700">
                      {detail || 'Verifique sua conexão com a internet e tente novamente.'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={onClose}
                className="flex-1"
              >
                Fechar
              </Button>
              <Button
                onClick={onCancel}
                className="flex-1"
              >
                Tentar Novamente
              </Button>
            </div>
          </>
        )}

        {/* Release Notes Dialog */}
        {type === 'releaseNotes' && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Info className="h-5 w-5 text-blue-600" />
                {title || 'Notas de Lançamento'}
              </DialogTitle>
            </DialogHeader>
            
            <div className="max-h-96 overflow-y-auto">
              <DialogDescription className="text-sm">
                {message ? (
                  <div className="space-y-2">
                    {message.split('\n').map((line, index) => (
                      <p key={index} className="leading-relaxed">
                        {line || <br />}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    Nenhuma nota de lançamento disponível.
                  </p>
                )}
              </DialogDescription>
            </div>
            
            <div className="flex justify-end pt-4 border-t">
              <Button onClick={onClose}>Fechar</Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}