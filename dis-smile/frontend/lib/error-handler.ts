/**
 * Frontend error handling utilities for consistent error management
 * Requirements: 3.2, 10.4
 */

export interface ErrorDetail {
  code: string
  message: string
  field?: string
  context?: Record<string, any>
}

export interface ErrorResponse {
  error: boolean
  error_code: string
  message: string
  details?: ErrorDetail[]
  timestamp: string
  request_id?: string
}

export interface CreditSystemError extends ErrorResponse {
  current_credits?: number
  required_credits?: number
}

export class ErrorHandler {
  /**
   * Parse error response from API
   */
  static parseError(error: any): ErrorResponse {
    // Handle fetch errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return {
        error: true,
        error_code: 'NETWORK_ERROR',
        message: 'Network connection failed. Please check your internet connection and try again.',
        timestamp: new Date().toISOString()
      }
    }

    // Handle structured API errors
    if (error?.detail && typeof error.detail === 'object') {
      return {
        error: true,
        error_code: error.detail.error_code || 'API_ERROR',
        message: error.detail.message || 'An error occurred',
        details: error.detail.details,
        timestamp: error.detail.timestamp || new Date().toISOString(),
        request_id: error.detail.request_id
      }
    }

    // Handle simple string errors
    if (typeof error?.detail === 'string') {
      return {
        error: true,
        error_code: 'API_ERROR',
        message: error.detail,
        timestamp: new Date().toISOString()
      }
    }

    // Handle generic errors
    return {
      error: true,
      error_code: 'UNKNOWN_ERROR',
      message: error?.message || 'An unexpected error occurred. Please try again.',
      timestamp: new Date().toISOString()
    }
  }

  /**
   * Get user-friendly error message based on error code
   */
  static getUserFriendlyMessage(errorCode: string, defaultMessage?: string): string {
    const messages: Record<string, string> = {
      // Authentication errors
      'INVALID_CREDENTIALS': 'The email or password you entered is incorrect. Please check your credentials and try again.',
      'TOKEN_EXPIRED': 'Your session has expired. Please sign in again to continue.',
      'UNAUTHORIZED_ACCESS': 'You don\'t have permission to access this resource.',
      
      // Credit system errors
      'INSUFFICIENT_CREDITS': 'You don\'t have enough credits for this action. Please purchase more credits to continue.',
      'CREDIT_PROCESSING_ERROR': 'There was an issue processing your credits. Please try again.',
      
      // Validation errors
      'VALIDATION_ERROR': 'Please check your input and correct any errors.',
      'FIELD_VALIDATION': 'Please check the highlighted fields and correct any errors.',
      
      // System errors
      'DATABASE_ERROR': 'A temporary system issue occurred. Please try again in a few moments.',
      'SERVICE_UNAVAILABLE': 'The service is temporarily unavailable. Please try again later.',
      'PROCESSING_ERROR': 'Processing failed. Please try again.',
      'NETWORK_ERROR': 'Network connection failed. Please check your internet connection.',
      
      // Smile processing errors
      'SMILE_PROCESSING_ERROR': 'Smile processing failed. Your credits have been preserved. Please try again.',
      'SMILE_PROCESSING_DB_ERROR': 'A database error occurred during processing. Your credits have been preserved.',
      
      // Admin panel errors
      'DASHBOARD_STATS_ERROR': 'Unable to load dashboard statistics. Some data may be temporarily unavailable.',
      
      // Generic errors
      'UNKNOWN_ERROR': 'An unexpected error occurred. Please try again or contact support if the problem persists.'
    }

    return messages[errorCode] || defaultMessage || messages['UNKNOWN_ERROR']
  }

  /**
   * Check if error is a credit-related error
   */
  static isCreditError(error: ErrorResponse): error is CreditSystemError {
    return error.error_code === 'INSUFFICIENT_CREDITS' || 
           error.error_code === 'CREDIT_PROCESSING_ERROR'
  }

  /**
   * Check if error is an authentication error
   */
  static isAuthError(error: ErrorResponse): boolean {
    return ['INVALID_CREDENTIALS', 'TOKEN_EXPIRED', 'UNAUTHORIZED_ACCESS'].includes(error.error_code)
  }

  /**
   * Check if error is a validation error
   */
  static isValidationError(error: ErrorResponse): boolean {
    return error.error_code === 'VALIDATION_ERROR' || error.error_code === 'FIELD_VALIDATION'
  }

  /**
   * Check if error is retryable
   */
  static isRetryable(error: ErrorResponse): boolean {
    const retryableCodes = [
      'NETWORK_ERROR',
      'SERVICE_UNAVAILABLE', 
      'DATABASE_ERROR',
      'PROCESSING_ERROR',
      'DASHBOARD_STATS_ERROR'
    ]
    return retryableCodes.includes(error.error_code)
  }

  /**
   * Get retry delay in milliseconds based on error type
   */
  static getRetryDelay(error: ErrorResponse): number {
    const delays: Record<string, number> = {
      'NETWORK_ERROR': 2000,
      'SERVICE_UNAVAILABLE': 5000,
      'DATABASE_ERROR': 3000,
      'PROCESSING_ERROR': 2000,
      'DASHBOARD_STATS_ERROR': 1000
    }
    return delays[error.error_code] || 2000
  }

  /**
   * Format validation errors for form display
   */
  static formatValidationErrors(error: ErrorResponse): Record<string, string> {
    const fieldErrors: Record<string, string> = {}
    
    if (error.details) {
      for (const detail of error.details) {
        if (detail.field) {
          fieldErrors[detail.field] = detail.message
        }
      }
    }
    
    return fieldErrors
  }

  /**
   * Log error for debugging (in development)
   */
  static logError(error: ErrorResponse, context?: Record<string, any>) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Error occurred:', {
        ...error,
        context,
        timestamp: new Date().toISOString()
      })
    }
  }
}

/**
 * Hook for handling API errors with automatic retry logic
 */
export function useErrorHandler() {
  const handleError = (error: any, context?: Record<string, any>) => {
    const parsedError = ErrorHandler.parseError(error)
    ErrorHandler.logError(parsedError, context)
    return parsedError
  }

  const handleApiCall = async <T>(
    apiCall: () => Promise<T>,
    options: {
      retries?: number
      onError?: (error: ErrorResponse) => void
      context?: Record<string, any>
    } = {}
  ): Promise<T> => {
    const { retries = 0, onError, context } = options
    let lastError: ErrorResponse

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await apiCall()
      } catch (error) {
        lastError = handleError(error, { ...context, attempt })
        
        if (attempt < retries && ErrorHandler.isRetryable(lastError)) {
          const delay = ErrorHandler.getRetryDelay(lastError)
          await new Promise(resolve => setTimeout(resolve, delay))
          continue
        }
        
        if (onError) {
          onError(lastError)
        }
        
        throw lastError
      }
    }

    throw lastError!
  }

  return {
    handleError,
    handleApiCall,
    parseError: ErrorHandler.parseError,
    getUserFriendlyMessage: ErrorHandler.getUserFriendlyMessage,
    isCreditError: ErrorHandler.isCreditError,
    isAuthError: ErrorHandler.isAuthError,
    isValidationError: ErrorHandler.isValidationError,
    isRetryable: ErrorHandler.isRetryable,
    formatValidationErrors: ErrorHandler.formatValidationErrors
  }
}