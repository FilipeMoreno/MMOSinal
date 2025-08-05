import { useCallback } from 'react'
import { useToast } from './useToast'

export interface ErrorHandlerOptions {
  showToast?: boolean
  toastTitle?: string
  logToConsole?: boolean
}

export function useErrorHandler() {
  const { toast } = useToast()

  const handleError = useCallback((
    error: any, 
    context?: string, 
    options: ErrorHandlerOptions = {}
  ) => {
    const { 
      showToast = true, 
      toastTitle = 'Erro', 
      logToConsole = true 
    } = options

    // Extract error information
    const errorCode = error.code || error.name || 'UNKNOWN_ERROR'
    const errorMessage = error.message || 'Erro desconhecido'
    const errorDetails = error.details || {}

    // Log to console if enabled
    if (logToConsole) {
      console.error(`❌ [${errorCode}] ${errorMessage}`, {
        context,
        details: errorDetails,
        stack: error.stack
      })
    }

    // Show toast notification if enabled
    if (showToast) {
      toast({
        title: toastTitle,
        description: errorMessage,
        variant: 'destructive'
      })
    }

    // Return structured error info
    return {
      code: errorCode,
      message: errorMessage,
      details: errorDetails,
      context
    }
  }, [toast])

  const handleSuccess = useCallback((
    message: string, 
    details?: any, 
    options: { showToast?: boolean; toastTitle?: string } = {}
  ) => {
    const { showToast = true, toastTitle = 'Sucesso' } = options

    console.log(`✅ ${message}`, details)

    if (showToast) {
      toast({
        title: toastTitle,
        description: message,
        variant: 'success'
      })
    }
  }, [toast])

  const handleWarning = useCallback((
    message: string, 
    details?: any, 
    options: { showToast?: boolean; toastTitle?: string } = {}
  ) => {
    const { showToast = false, toastTitle = 'Aviso' } = options

    console.warn(`⚠️ ${message}`, details)

    if (showToast) {
      toast({
        title: toastTitle,
        description: message,
        variant: 'default'
      })
    }
  }, [toast])

  const handleInfo = useCallback((
    message: string, 
    details?: any
  ) => {
    console.log(`ℹ️ ${message}`, details)
  }, [])

  return {
    handleError,
    handleSuccess,
    handleWarning,
    handleInfo
  }
}