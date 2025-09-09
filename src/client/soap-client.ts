/**
 * SOAP client wrapper for PropertyWare API
 */

import * as soap from 'soap';
import { EventEmitter } from 'events';
import retry from 'retry';
import { ErrorHandler } from '../utils/error-handler';

export interface SOAPClientConfig {
  url: string;
  wsdl: string;
  username: string;
  password: string;
  timeout?: number;
  retryAttempts?: number;
}

export class SOAPClient extends EventEmitter {
  private config: SOAPClientConfig;
  private client?: soap.Client;
  private isInitialized = false;

  constructor(config: SOAPClientConfig) {
    super();
    this.config = {
      timeout: 30000,
      retryAttempts: 3,
      ...config
    };
  }

  /**
   * Initialize SOAP client
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      // Create SOAP client with authentication
      const options = {
        wsdl_options: {
          timeout: this.config.timeout,
          auth: {
            username: this.config.username,
            password: this.config.password
          }
        },
        endpoint: this.config.url
      };

      this.client = await soap.createClientAsync(this.config.wsdl, options);

      // Add authentication to all requests
      this.client.setSecurity(new soap.BasicAuthSecurity(
        this.config.username,
        this.config.password
      ));

      // Set timeout for requests
      if (this.config.timeout) {
        this.client.setOptions({
          timeout: this.config.timeout
        });
      }

      // Add request/response logging
      this.client.on('request', (xml: string, eid: string) => {
        this.emit('request', { xml, eid });
      });

      this.client.on('response', (xml: string, eid: string) => {
        this.emit('response', { xml, eid });
      });

      this.client.on('soapError', (error: any, eid: string) => {
        this.emit('error', { error, eid });
      });

      this.isInitialized = true;
      this.emit('initialized');
    } catch (error) {
      throw ErrorHandler.handle(error, 'SOAP_CLIENT_INIT_FAILED');
    }
  }

  /**
   * Call SOAP method with retry logic
   */
  async call(method: string, args: any): Promise<any> {
    if (!this.client) {
      throw new Error('SOAP client not initialized');
    }

    const operation = retry.operation({
      retries: this.config.retryAttempts || 3,
      factor: 2,
      minTimeout: 1000,
      maxTimeout: 30000,
      randomize: true
    });

    return new Promise((resolve, reject) => {
      operation.attempt(async (currentAttempt) => {
        try {
          // Check if method exists
          if (!this.client![method]) {
            throw new Error(`Method '${method}' not found in SOAP service`);
          }

          // Make SOAP call
          const [result, rawResponse, soapHeader, rawRequest] = await this.client![method + 'Async'](args);

          // Emit metrics
          this.emit('call', {
            method,
            attempt: currentAttempt,
            success: true
          });

          resolve(result);
        } catch (error: any) {
          const pwError = ErrorHandler.handle(error, `SOAP_CALL_${method.toUpperCase()}_FAILED`);

          // Check if we should retry
          if (operation.retry(error) && ErrorHandler.isRetryable(pwError)) {
            this.emit('retry', {
              method,
              attempt: currentAttempt,
              error: pwError
            });
            return;
          }

          // Emit final error
          this.emit('call', {
            method,
            attempt: currentAttempt,
            success: false,
            error: pwError
          });

          reject(pwError);
        }
      });
    });
  }

  /**
   * Close SOAP client
   */
  async close(): Promise<void> {
    if (this.client) {
      // SOAP client doesn't have explicit close, but we can clean up
      this.client.removeAllListeners();
      this.client = undefined;
      this.isInitialized = false;
      this.emit('closed');
    }
  }

  /**
   * Get available methods from WSDL
   */
  getMethods(): string[] {
    if (!this.client) {
      return [];
    }

    const methods: string[] = [];
    const services = this.client.describe();

    for (const serviceName in services) {
      const service = services[serviceName];
      for (const portName in service) {
        const port = service[portName];
        for (const methodName in port) {
          methods.push(methodName);
        }
      }
    }

    return methods;
  }

  /**
   * Get method signature from WSDL
   */
  getMethodSignature(method: string): any {
    if (!this.client) {
      return null;
    }

    const services = this.client.describe();

    for (const serviceName in services) {
      const service = services[serviceName];
      for (const portName in service) {
        const port = service[portName];
        if (port[method]) {
          return port[method];
        }
      }
    }

    return null;
  }
}