import React from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog'
import { Button } from '../components/ui/button'

interface ConfirmDialogOptions {
  title: string
  description: string
  confirmText?: string
  cancelText?: string
  variant?: 'default' | 'destructive'
}

interface ConfirmDialogContextType {
  confirm: (options: ConfirmDialogOptions) => Promise<boolean>
}

const ConfirmDialogContext = React.createContext<ConfirmDialogContextType | null>(null)

export function ConfirmDialogProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = React.useState(false)
  const [options, setOptions] = React.useState<ConfirmDialogOptions | null>(null)
  const [resolve, setResolve] = React.useState<((value: boolean) => void) | null>(null)

  const confirm = React.useCallback((options: ConfirmDialogOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setOptions(options)
      setResolve(() => resolve)
      setIsOpen(true)
    })
  }, [])

  const handleConfirm = React.useCallback(() => {
    resolve?.(true)
    setIsOpen(false)
    setOptions(null)
    setResolve(null)
  }, [resolve])

  const handleCancel = React.useCallback(() => {
    resolve?.(false)
    setIsOpen(false)
    setOptions(null)
    setResolve(null)
  }, [resolve])

  return (
    <ConfirmDialogContext.Provider value={{ confirm }}>
      {children}
      <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{options?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {options?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild onClick={handleCancel}>
              <Button variant="outline">
                {options?.cancelText || 'Cancelar'}
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild onClick={handleConfirm}>
              <Button variant={options?.variant || 'default'}>
                {options?.confirmText || 'Confirmar'}
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmDialogContext.Provider>
  )
}

export function useConfirmDialog() {
  const context = React.useContext(ConfirmDialogContext)
  if (!context) {
    throw new Error('useConfirmDialog must be used within a ConfirmDialogProvider')
  }
  return context
}