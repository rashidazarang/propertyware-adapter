/**
 * Error handler for PropertyWare API errors
 */

import { PropertyWareError } from '../types';

export class ErrorHandler {
  /**
   * Handle and transform errors from PropertyWare API
   */
  static handle(error: any, context?: string): PropertyWareError {
    const pwError = new Error() as PropertyWareError;

    // Handle SOAP faults
    if (error.root && error.root.Envelope && error.root.Envelope.Body && error.root.Envelope.Body.Fault) {
      const fault = error.root.Envelope.Body.Fault;
      pwError.message = fault.faultstring || 'SOAP fault occurred';
      pwError.code = fault.faultcode || 'SOAP_FAULT';
      pwError.details = fault.detail || {};
    }
    // Handle HTTP errors
    else if (error.response) {
      pwError.message = error.response.statusText || 'HTTP error occurred';
      pwError.code = this.mapHttpStatusToCode(error.response.status);
      pwError.statusCode = error.response.status;
      pwError.details = error.response.data || {};
    }
    // Handle timeout errors
    else if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      pwError.message = 'Request timeout';
      pwError.code = 'TIMEOUT';
      pwError.details = { timeout: true };
    }
    // Handle network errors
    else if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      pwError.message = 'Unable to connect to PropertyWare API';
      pwError.code = 'CONNECTION_FAILED';
      pwError.details = { network: true };
    }
    // Handle rate limit errors
    else if (error.message && error.message.includes('rate limit')) {
      pwError.message = 'Rate limit exceeded';
      pwError.code = 'RATE_LIMIT_EXCEEDED';
      pwError.statusCode = 429;
    }
    // Handle authentication errors
    else if (error.message && (error.message.includes('authentication') || error.message.includes('unauthorized'))) {
      pwError.message = 'Authentication failed';
      pwError.code = 'AUTH_FAILED';
      pwError.statusCode = 401;
    }
    // Generic error
    else {
      pwError.message = error.message || 'Unknown error occurred';
      pwError.code = context || 'UNKNOWN_ERROR';
      pwError.details = error;
    }

    // Add context if provided
    if (context) {
      pwError.message = `${context}: ${pwError.message}`;
    }

    // Preserve stack trace
    if (error.stack) {
      pwError.stack = error.stack;
    }

    return pwError;
  }

  /**
   * Map HTTP status codes to error codes
   */
  private static mapHttpStatusToCode(status: number): string {
    switch (status) {
      case 400:
        return 'BAD_REQUEST';
      case 401:
        return 'UNAUTHORIZED';
      case 403:
        return 'FORBIDDEN';
      case 404:
        return 'NOT_FOUND';
      case 429:
        return 'RATE_LIMIT_EXCEEDED';
      case 500:
        return 'SERVER_ERROR';
      case 502:
        return 'BAD_GATEWAY';
      case 503:
        return 'SERVICE_UNAVAILABLE';
      case 504:
        return 'GATEWAY_TIMEOUT';
      default:
        return `HTTP_${status}`;
    }
  }

  /**
   * Check if error is retryable
   */
  static isRetryable(error: PropertyWareError): boolean {
    const retryableCodes = [
      'TIMEOUT',
      'CONNECTION_FAILED',
      'RATE_LIMIT_EXCEEDED',
      'SERVER_ERROR',
      'BAD_GATEWAY',
      'SERVICE_UNAVAILABLE',
      'GATEWAY_TIMEOUT'
    ];

    return retryableCodes.includes(error.code) || 
           (error.statusCode !== undefined && error.statusCode >= 500);
  }

  /**
   * Get retry delay based on error type
   */
  static getRetryDelay(error: PropertyWareError, attempt: number): number {
    // Rate limit errors should wait longer
    if (error.code === 'RATE_LIMIT_EXCEEDED') {
      return Math.min(60000, 1000 * Math.pow(2, attempt)); // Up to 60 seconds
    }

    // Exponential backoff for other errors
    return Math.min(30000, 1000 * Math.pow(2, attempt - 1)); // Up to 30 seconds
  }
}