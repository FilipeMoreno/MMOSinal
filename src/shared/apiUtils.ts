import type { APIResponse, StandardError } from './types'
import { ErrorLogger, ERROR_MESSAGES } from './errorCodes'

export function createSuccessResponse<T>(data: T): APIResponse<T> {
  return {
    success: true,
    data
  }
}

export function createErrorResponse(
  errorCode: string, 
  details?: any, 
  context?: string
): APIResponse {
  const error: StandardError = {
    code: errorCode,
    message: ERROR_MESSAGES[errorCode] || 'Erro desconhecido',
    details,
    context,
    timestamp: new Date().toISOString()
  }

  // Log the error
  ErrorLogger.log(errorCode, details, context)

  return {
    success: false,
    error
  }
}

export function wrapAsyncOperation<T>(
  operation: () => Promise<T>, 
  context?: string
): Promise<APIResponse<T>> {
  return operation()
    .then(data => createSuccessResponse(data))
    .catch(error => {
      const errorCode = error.code || 'UNKNOWN_ERROR'
      return createErrorResponse(errorCode, { originalError: error.message }, context)
    })
}

export function wrapSyncOperation<T>(
  operation: () => T, 
  context?: string
): APIResponse<T> {
  try {
    const data = operation()
    return createSuccessResponse(data)
  } catch (error: any) {
    const errorCode = error.code || 'UNKNOWN_ERROR'
    return createErrorResponse(errorCode, { originalError: error.message }, context)
  }
}