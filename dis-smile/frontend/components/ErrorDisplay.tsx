/**
 * Error display components for user-friendly error messages
 * Requirements: 3.2, 10.4
 */

import React from 'react'
import { ErrorResponse, ErrorHandler } from '../lib/error-handler'
import { LoadingButton } from './LoadingStates'

interface ErrorDisplayProps {
  error: ErrorResponse | null
  onRetry?: () => void
  onDismiss?: () => void
  isRetrying?: boolean
  className?: string
  showDetails?: boolean
}

export function ErrorDisplay({ 
  error, 
  onRetry, 
  onDismiss, 
  isRetrying = false, 
  className = '',
  showDetails = false 
}: ErrorDisplayProps) {
  if (!error) return null

  const isRetryable = ErrorHandler.isRetryable(error)
  const isCreditError = ErrorHandler.isCreditError(error)
  const isAuthError = ErrorHandler.isAuthError(error)

  const getErrorIcon = () => {
    if (isCreditError) {
      return (
        <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
      )
    }

    if (isAuthError) {
      return (
        <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
        </svg>
      )
    }

    return (
      <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
      </svg>
    )
  }

  const getBackgroundColor = () => {
    if (isCreditError) return 'bg-yellow-50 border-yellow-200'
    if (isAuthError) return 'bg-red-50 border-red-200'
    return 'bg-red-50 border-red-200'
  }

  const getTextColor = () => {
    if (isCreditError) return 'text-yellow-800'
    if (isAuthError) return 'text-red-800'
    return 'text-red-800'
  }

  const getButtonColor = () => {
    if (isCreditError) return 'bg-yellow-100 hover:bg-yellow-200 text-yellow-800 border-yellow-300'
    return 'bg-red-100 hover:bg-red-200 text-red-800 border-red-300'
  }

  return (
    <div className={`rounded-md border p-4 ${getBackgroundColor()} ${className}`}>
      <div className="flex">
        <div className="flex-shrink-0">
          {getErrorIcon()}
        </div>
        <div className="ml-3 flex-1">
          <h3 className={`text-sm font-medium ${getTextColor()}`}>
            {isCreditError ? 'Credit Issue' : isAuthError ? 'Authentication Required' : 'Error'}
          </h3>
          <div className={`mt-2 text-sm ${getTextColor()}`}>
            <p>{ErrorHandler.getUserFriendlyMessage(error.error_code, error.message)}</p>
            
            {/* Show credit information for credit errors */}
            {isCreditError && 'current_credits' in error && (
              <p className="mt-1">
                Current credits: {error.current_credits} | Required: {error.required_credits || 1}
              </p>
            )}
            
            {/* Show validation details */}
            {error.details && error.details.length > 0 && showDetails && (
              <ul className="mt-2 list-disc list-inside space-y-1">
                {error.details.map((detail, index) => (
                  <li key={index}>
                    {detail.field && <strong>{detail.field}:</strong>} {detail.message}
                  </li>
                ))}
              </ul>
            )}
            
            {/* Show request ID for debugging */}
            {error.request_id && showDetails && (
              <p className="mt-2 text-xs opacity-75">
                Request ID: {error.request_id}
              </p>
            )}
          </div>
          
          <div className="mt-4 flex space-x-2">
            {/* Retry button for retryable errors */}
            {isRetryable && onRetry && (
              <LoadingButton
                isLoading={isRetrying}
                loadingText="Retrying..."
                onClick={onRetry}
                className={getButtonColor()}
              >
                Try Again
              </LoadingButton>
            )}
            
            {/* Credit purchase button for credit errors */}
            {isCreditError && (
              <button
                onClick={() => window.location.href = '/credits'}
                className="px-3 py-2 text-sm font-medium text-blue-600 bg-blue-100 border border-blue-300 rounded-md hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Purchase Credits
              </button>
            )}
            
            {/* Sign in button for auth errors */}
            {isAuthError && (
              <button
                onClick={() => window.location.href = '/auth/signin'}
                className="px-3 py-2 text-sm font-medium text-blue-600 bg-blue-100 border border-blue-300 rounded-md hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Sign In
              </button>
            )}
            
            {/* Dismiss button */}
            {onDismiss && (
              <button
                onClick={onDismiss}
                className={`px-3 py-2 text-sm font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 ${getButtonColor()}`}
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

interface InlineErrorProps {
  message: string
  className?: string
}

export function InlineError({ message, className = '' }: InlineErrorProps) {
  return (
    <p className={`text-sm text-red-600 mt-1 ${className}`}>
      {message}
    </p>
  )
}

interface FormErrorsProps {
  errors: Record<string, string>
  className?: string
}

export function FormErrors({ errors, className = '' }: FormErrorsProps) {
  const errorEntries = Object.entries(errors)
  
  if (errorEntries.length === 0) return null

  return (
    <div className={`rounded-md bg-red-50 border border-red-200 p-4 ${className}`}>
      <div className="flex">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <h3 className="text-sm font-medium text-red-800">
            Please correct the following errors:
          </h3>
          <div className="mt-2 text-sm text-red-700">
            <ul className="list-disc list-inside space-y-1">
              {errorEntries.map(([field, message]) => (
                <li key={field}>
                  <strong className="capitalize">{field.replace('_', ' ')}:</strong> {message}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

interface ToastErrorProps {
  error: ErrorResponse
  onClose: () => void
  autoClose?: boolean
  duration?: number
}

export function ToastError({ error, onClose, autoClose = true, duration = 5000 }: ToastErrorProps) {
  React.useEffect(() => {
    if (autoClose) {
      const timer = setTimeout(onClose, duration)
      return () => clearTimeout(timer)
    }
  }, [autoClose, duration, onClose])

  const isCreditError = ErrorHandler.isCreditError(error)
  const isAuthError = ErrorHandler.isAuthError(error)

  return (
    <div className="fixed top-4 right-4 max-w-sm w-full bg-white shadow-lg rounded-lg pointer-events-auto ring-1 ring-black ring-opacity-5 z-50">
      <div className="p-4">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            {isCreditError ? (
              <svg className="h-6 w-6 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            ) : (
              <svg className="h-6 w-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </div>
          <div className="ml-3 w-0 flex-1">
            <p className="text-sm font-medium text-gray-900">
              {isCreditError ? 'Credit Issue' : isAuthError ? 'Authentication Required' : 'Error'}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {ErrorHandler.getUserFriendlyMessage(error.error_code, error.message)}
            </p>
          </div>
          <div className="ml-4 flex-shrink-0 flex">
            <button
              onClick={onClose}
              className="bg-white rounded-md inline-flex text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <span className="sr-only">Close</span>
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}