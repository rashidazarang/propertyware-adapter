/**
 * PropertyWare SOAP API Adapter
 * Provides a clean interface for PropertyWare property management operations
 */

import { createClient, Client } from 'soap';
import axios from 'axios';
import pLimit from 'p-limit';
import retry from 'retry';
import { EventEmitter } from 'events';
import {
  PropertyWareConfig,
  Portfolio,
  Building,
  WorkOrder,
  Lease,
  Tenant,
  PaginationOptions,
  WorkOrderFilters,
  LeaseFilters
} from './types';
import { RateLimiter } from './utils/rate-limiter';
import { SOAPClient } from './client/soap-client';
import { ErrorHandler } from './utils/error-handler';

export class PropertyWareAdapter extends EventEmitter {
  private config: PropertyWareConfig;
  private soapClient?: SOAPClient;
  private rateLimiter: RateLimiter;
  private isConnected: boolean = false;

  constructor(config: PropertyWareConfig) {
    super();
    this.config = {
      ...config,
      options: {
        rateLimit: 2,
        retryAttempts: 3,
        timeout: 30000,
        batchSize: 100,
        ...config.options
      }
    };

    // Initialize rate limiter (PropertyWare allows 2 requests per second)
    this.rateLimiter = new RateLimiter(this.config.options.rateLimit || 2);
  }

  /**
   * Connect to PropertyWare SOAP API
   */
  async connect(): Promise<void> {
    if (this.isConnected) {
      return;
    }

    try {
      this.soapClient = new SOAPClient({
        url: this.config.url,
        wsdl: this.config.wsdl,
        username: this.config.username,
        password: this.config.password,
        timeout: this.config.options?.timeout
      });

      await this.soapClient.initialize();
      this.isConnected = true;
      this.emit('connected');
    } catch (error) {
      throw ErrorHandler.handle(error, 'CONNECTION_FAILED');
    }
  }

  /**
   * Disconnect from PropertyWare
   */
  async disconnect(): Promise<void> {
    if (this.soapClient) {
      await this.soapClient.close();
      this.isConnected = false;
      this.emit('disconnected');
    }
  }

  /**
   * Ensure connection is established
   */
  private async ensureConnected(): Promise<void> {
    if (!this.isConnected) {
      await this.connect();
    }
  }

  // ========== Portfolio Operations ==========

  /**
   * Get all portfolios
   */
  async getPortfolios(options?: PaginationOptions): Promise<Portfolio[]> {
    await this.ensureConnected();
    await this.rateLimiter.acquire();

    try {
      const response = await this.soapClient!.call('getPortfolios', {
        limit: options?.limit || 100,
        offset: options?.offset || 0
      });

      return this.parsePortfolios(response);
    } catch (error) {
      throw ErrorHandler.handle(error, 'GET_PORTFOLIOS_FAILED');
    }
  }

  /**
   * Get portfolio by ID
   */
  async getPortfolio(id: string): Promise<Portfolio> {
    await this.ensureConnected();
    await this.rateLimiter.acquire();

    try {
      const response = await this.soapClient!.call('getPortfolio', { id });
      return this.parsePortfolio(response);
    } catch (error) {
      throw ErrorHandler.handle(error, 'GET_PORTFOLIO_FAILED');
    }
  }

  /**
   * Create a new portfolio
   */
  async createPortfolio(data: Partial<Portfolio>): Promise<Portfolio> {
    await this.ensureConnected();
    await this.rateLimiter.acquire();

    try {
      const response = await this.soapClient!.call('createPortfolio', {
        portfolio: this.formatPortfolioForSOAP(data)
      });
      return this.parsePortfolio(response);
    } catch (error) {
      throw ErrorHandler.handle(error, 'CREATE_PORTFOLIO_FAILED');
    }
  }

  /**
   * Update portfolio
   */
  async updatePortfolio(id: string, data: Partial<Portfolio>): Promise<Portfolio> {
    await this.ensureConnected();
    await this.rateLimiter.acquire();

    try {
      const response = await this.soapClient!.call('updatePortfolio', {
        id,
        portfolio: this.formatPortfolioForSOAP(data)
      });
      return this.parsePortfolio(response);
    } catch (error) {
      throw ErrorHandler.handle(error, 'UPDATE_PORTFOLIO_FAILED');
    }
  }

  // ========== Building Operations ==========

  /**
   * Get all buildings
   */
  async getBuildings(portfolioId?: string): Promise<Building[]> {
    await this.ensureConnected();
    await this.rateLimiter.acquire();

    try {
      const params: any = {};
      if (portfolioId) params.portfolioId = portfolioId;

      const response = await this.soapClient!.call('getBuildings', params);
      return this.parseBuildings(response);
    } catch (error) {
      throw ErrorHandler.handle(error, 'GET_BUILDINGS_FAILED');
    }
  }

  /**
   * Get building by ID
   */
  async getBuilding(id: string): Promise<Building> {
    await this.ensureConnected();
    await this.rateLimiter.acquire();

    try {
      const response = await this.soapClient!.call('getBuilding', { id });
      return this.parseBuilding(response);
    } catch (error) {
      throw ErrorHandler.handle(error, 'GET_BUILDING_FAILED');
    }
  }

  // ========== Work Order Operations ==========

  /**
   * Get work orders with filters
   */
  async getWorkOrders(filters?: WorkOrderFilters): Promise<WorkOrder[]> {
    await this.ensureConnected();
    
    const allWorkOrders: WorkOrder[] = [];
    const batchSize = this.config.options?.batchSize || 100;
    let offset = 0;
    let hasMore = true;

    while (hasMore) {
      await this.rateLimiter.acquire();

      try {
        const params = this.buildWorkOrderQuery(filters, offset, batchSize);
        const response = await this.soapClient!.call('getWorkOrders', params);
        const workOrders = this.parseWorkOrders(response);

        allWorkOrders.push(...workOrders);

        if (workOrders.length < batchSize) {
          hasMore = false;
        } else {
          offset += batchSize;
        }
      } catch (error) {
        throw ErrorHandler.handle(error, 'GET_WORK_ORDERS_FAILED');
      }
    }

    return allWorkOrders;
  }

  /**
   * Get work order by ID
   */
  async getWorkOrder(id: string): Promise<WorkOrder> {
    await this.ensureConnected();
    await this.rateLimiter.acquire();

    try {
      const response = await this.soapClient!.call('getWorkOrder', { id });
      return this.parseWorkOrder(response);
    } catch (error) {
      throw ErrorHandler.handle(error, 'GET_WORK_ORDER_FAILED');
    }
  }

  /**
   * Create work order
   */
  async createWorkOrder(data: Partial<WorkOrder>): Promise<WorkOrder> {
    await this.ensureConnected();
    await this.rateLimiter.acquire();

    try {
      const response = await this.soapClient!.call('createWorkOrder', {
        workOrder: this.formatWorkOrderForSOAP(data)
      });
      return this.parseWorkOrder(response);
    } catch (error) {
      throw ErrorHandler.handle(error, 'CREATE_WORK_ORDER_FAILED');
    }
  }

  /**
   * Update work order
   */
  async updateWorkOrder(id: string, data: Partial<WorkOrder>): Promise<WorkOrder> {
    await this.ensureConnected();
    await this.rateLimiter.acquire();

    try {
      const response = await this.soapClient!.call('updateWorkOrder', {
        id,
        workOrder: this.formatWorkOrderForSOAP(data)
      });
      return this.parseWorkOrder(response);
    } catch (error) {
      throw ErrorHandler.handle(error, 'UPDATE_WORK_ORDER_FAILED');
    }
  }

  /**
   * Batch update work orders
   */
  async batchUpdateWorkOrders(updates: Array<{ id: string; data: Partial<WorkOrder> }>): Promise<void> {
    await this.ensureConnected();

    // Process in batches to respect rate limits
    const limit = pLimit(this.config.options?.rateLimit || 2);
    const promises = updates.map(update =>
      limit(() => this.updateWorkOrder(update.id, update.data))
    );

    await Promise.all(promises);
  }

  // ========== Lease Operations ==========

  /**
   * Get leases with filters
   */
  async getLeases(filters?: LeaseFilters): Promise<Lease[]> {
    await this.ensureConnected();
    await this.rateLimiter.acquire();

    try {
      const params = this.buildLeaseQuery(filters);
      const response = await this.soapClient!.call('getLeases', params);
      return this.parseLeases(response);
    } catch (error) {
      throw ErrorHandler.handle(error, 'GET_LEASES_FAILED');
    }
  }

  /**
   * Get lease by ID
   */
  async getLease(id: string): Promise<Lease> {
    await this.ensureConnected();
    await this.rateLimiter.acquire();

    try {
      const response = await this.soapClient!.call('getLease', { id });
      return this.parseLease(response);
    } catch (error) {
      throw ErrorHandler.handle(error, 'GET_LEASE_FAILED');
    }
  }

  // ========== Tenant Operations ==========

  /**
   * Get all tenants
   */
  async getTenants(options?: PaginationOptions): Promise<Tenant[]> {
    await this.ensureConnected();
    await this.rateLimiter.acquire();

    try {
      const response = await this.soapClient!.call('getTenants', {
        limit: options?.limit || 100,
        offset: options?.offset || 0
      });
      return this.parseTenants(response);
    } catch (error) {
      throw ErrorHandler.handle(error, 'GET_TENANTS_FAILED');
    }
  }

  /**
   * Get tenant by ID
   */
  async getTenant(id: string): Promise<Tenant> {
    await this.ensureConnected();
    await this.rateLimiter.acquire();

    try {
      const response = await this.soapClient!.call('getTenant', { id });
      return this.parseTenant(response);
    } catch (error) {
      throw ErrorHandler.handle(error, 'GET_TENANT_FAILED');
    }
  }

  // ========== Private Helper Methods ==========

  private parsePortfolios(response: any): Portfolio[] {
    // Parse SOAP response to Portfolio objects
    // Implementation based on PropertyWare's response structure
    return response.portfolios || [];
  }

  private parsePortfolio(response: any): Portfolio {
    return response.portfolio || {};
  }

  private parseBuildings(response: any): Building[] {
    return response.buildings || [];
  }

  private parseBuilding(response: any): Building {
    return response.building || {};
  }

  private parseWorkOrders(response: any): WorkOrder[] {
    return response.workOrders || [];
  }

  private parseWorkOrder(response: any): WorkOrder {
    return response.workOrder || {};
  }

  private parseLeases(response: any): Lease[] {
    return response.leases || [];
  }

  private parseLease(response: any): Lease {
    return response.lease || {};
  }

  private parseTenants(response: any): Tenant[] {
    return response.tenants || [];
  }

  private parseTenant(response: any): Tenant {
    return response.tenant || {};
  }

  private formatPortfolioForSOAP(data: Partial<Portfolio>): any {
    // Format portfolio data for SOAP request
    return {
      Name: data.name,
      Code: data.code,
      Active: data.active
    };
  }

  private formatWorkOrderForSOAP(data: Partial<WorkOrder>): any {
    // Format work order data for SOAP request
    return {
      PortfolioID: data.portfolioId,
      BuildingID: data.buildingId,
      UnitID: data.unitId,
      Type: data.type,
      Priority: data.priority,
      Status: data.status,
      Description: data.description
    };
  }

  private buildWorkOrderQuery(filters?: WorkOrderFilters, offset = 0, limit = 100): any {
    const query: any = {
      offset,
      limit
    };

    if (filters) {
      if (filters.portfolioId) query.portfolioId = filters.portfolioId;
      if (filters.portfolioIds) query.portfolioIds = filters.portfolioIds;
      if (filters.status) query.status = filters.status;
      if (filters.priority) query.priority = filters.priority;
      if (filters.dateFrom) query.dateFrom = filters.dateFrom;
      if (filters.dateTo) query.dateTo = filters.dateTo;
    }

    return query;
  }

  private buildLeaseQuery(filters?: LeaseFilters): any {
    const query: any = {};

    if (filters) {
      if (filters.portfolioId) query.portfolioId = filters.portfolioId;
      if (filters.buildingId) query.buildingId = filters.buildingId;
      if (filters.unitId) query.unitId = filters.unitId;
      if (filters.expiresWithin) {
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + filters.expiresWithin);
        query.expiryDateBefore = expiryDate;
      }
    }

    return query;
  }
}

// Export types
export * from './types';
export { RateLimiter } from './utils/rate-limiter';
export { SOAPClient } from './client/soap-client';