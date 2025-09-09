/**
 * Unit tests for PropertyWare Adapter
 */

import { PropertyWareAdapter } from '../src';
import { SOAPClient } from '../src/client/soap-client';
import { RateLimiter } from '../src/utils/rate-limiter';

// Mock dependencies
jest.mock('../src/client/soap-client');
jest.mock('../src/utils/rate-limiter');

describe('PropertyWareAdapter', () => {
  let adapter: PropertyWareAdapter;
  let mockSoapClient: jest.Mocked<SOAPClient>;
  let mockRateLimiter: jest.Mocked<RateLimiter>;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Create adapter instance
    adapter = new PropertyWareAdapter({
      username: 'test-user',
      password: 'test-pass',
      url: 'https://test.propertyware.com',
      wsdl: 'https://test.propertyware.com/services?wsdl',
      options: {
        rateLimit: 2,
        timeout: 30000
      }
    });

    // Get mock instances
    mockSoapClient = (SOAPClient as jest.MockedClass<typeof SOAPClient>).mock.instances[0] as jest.Mocked<SOAPClient>;
    mockRateLimiter = (RateLimiter as jest.MockedClass<typeof RateLimiter>).mock.instances[0] as jest.Mocked<RateLimiter>;
  });

  describe('Connection', () => {
    it('should connect successfully', async () => {
      mockSoapClient.initialize.mockResolvedValue(undefined);
      
      await adapter.connect();
      
      expect(mockSoapClient.initialize).toHaveBeenCalledTimes(1);
    });

    it('should not reconnect if already connected', async () => {
      mockSoapClient.initialize.mockResolvedValue(undefined);
      
      await adapter.connect();
      await adapter.connect();
      
      expect(mockSoapClient.initialize).toHaveBeenCalledTimes(1);
    });

    it('should handle connection errors', async () => {
      mockSoapClient.initialize.mockRejectedValue(new Error('Connection failed'));
      
      await expect(adapter.connect()).rejects.toThrow();
    });
  });

  describe('Portfolio Operations', () => {
    beforeEach(async () => {
      mockSoapClient.initialize.mockResolvedValue(undefined);
      mockRateLimiter.acquire.mockResolvedValue(undefined);
      await adapter.connect();
    });

    it('should fetch portfolios', async () => {
      const mockPortfolios = [
        { id: '1', name: 'Portfolio 1', active: true },
        { id: '2', name: 'Portfolio 2', active: true }
      ];

      mockSoapClient.call.mockResolvedValue({ portfolios: mockPortfolios });
      
      const portfolios = await adapter.getPortfolios();
      
      expect(mockRateLimiter.acquire).toHaveBeenCalled();
      expect(mockSoapClient.call).toHaveBeenCalledWith('getPortfolios', {
        limit: 100,
        offset: 0
      });
      expect(portfolios).toEqual(mockPortfolios);
    });

    it('should fetch portfolio by ID', async () => {
      const mockPortfolio = { id: '1', name: 'Portfolio 1', active: true };
      
      mockSoapClient.call.mockResolvedValue({ portfolio: mockPortfolio });
      
      const portfolio = await adapter.getPortfolio('1');
      
      expect(mockRateLimiter.acquire).toHaveBeenCalled();
      expect(mockSoapClient.call).toHaveBeenCalledWith('getPortfolio', { id: '1' });
      expect(portfolio).toEqual(mockPortfolio);
    });

    it('should create portfolio', async () => {
      const newPortfolio = { name: 'New Portfolio', active: true };
      const createdPortfolio = { id: '3', ...newPortfolio };
      
      mockSoapClient.call.mockResolvedValue({ portfolio: createdPortfolio });
      
      const result = await adapter.createPortfolio(newPortfolio);
      
      expect(mockRateLimiter.acquire).toHaveBeenCalled();
      expect(mockSoapClient.call).toHaveBeenCalledWith('createPortfolio', {
        portfolio: {
          Name: 'New Portfolio',
          Code: undefined,
          Active: true
        }
      });
      expect(result).toEqual(createdPortfolio);
    });
  });

  describe('Work Order Operations', () => {
    beforeEach(async () => {
      mockSoapClient.initialize.mockResolvedValue(undefined);
      mockRateLimiter.acquire.mockResolvedValue(undefined);
      await adapter.connect();
    });

    it('should fetch work orders with filters', async () => {
      const mockWorkOrders = [
        { id: '1', status: 'Open', priority: 'High' },
        { id: '2', status: 'Open', priority: 'Medium' }
      ];

      mockSoapClient.call.mockResolvedValue({ workOrders: mockWorkOrders });
      
      const workOrders = await adapter.getWorkOrders({
        portfolioId: '1',
        status: 'Open'
      });
      
      expect(mockRateLimiter.acquire).toHaveBeenCalled();
      expect(mockSoapClient.call).toHaveBeenCalledWith('getWorkOrders', {
        offset: 0,
        limit: 100,
        portfolioId: '1',
        status: 'Open'
      });
      expect(workOrders).toEqual(mockWorkOrders);
    });

    it('should handle pagination for work orders', async () => {
      const batch1 = Array(100).fill(null).map((_, i) => ({ id: `${i}`, status: 'Open' }));
      const batch2 = Array(50).fill(null).map((_, i) => ({ id: `${i + 100}`, status: 'Open' }));
      
      mockSoapClient.call
        .mockResolvedValueOnce({ workOrders: batch1 })
        .mockResolvedValueOnce({ workOrders: batch2 });
      
      const workOrders = await adapter.getWorkOrders();
      
      expect(mockSoapClient.call).toHaveBeenCalledTimes(2);
      expect(workOrders).toHaveLength(150);
    });

    it('should batch update work orders', async () => {
      const updates = [
        { id: '1', data: { status: 'In Progress' } },
        { id: '2', data: { status: 'Completed' } }
      ];

      mockSoapClient.call.mockResolvedValue({ workOrder: {} });
      
      await adapter.batchUpdateWorkOrders(updates);
      
      // Should respect rate limiting
      expect(mockRateLimiter.acquire).toHaveBeenCalled();
    });
  });

  describe('Rate Limiting', () => {
    it('should initialize rate limiter with correct limit', () => {
      const customAdapter = new PropertyWareAdapter({
        username: 'test',
        password: 'test',
        url: 'test',
        wsdl: 'test',
        options: { rateLimit: 5 }
      });

      expect(RateLimiter).toHaveBeenCalledWith(5);
    });

    it('should default to 2 requests per second', () => {
      const defaultAdapter = new PropertyWareAdapter({
        username: 'test',
        password: 'test',
        url: 'test',
        wsdl: 'test'
      });

      expect(RateLimiter).toHaveBeenCalledWith(2);
    });
  });

  describe('Error Handling', () => {
    beforeEach(async () => {
      mockSoapClient.initialize.mockResolvedValue(undefined);
      mockRateLimiter.acquire.mockResolvedValue(undefined);
      await adapter.connect();
    });

    it('should handle SOAP errors', async () => {
      const soapError = new Error('SOAP fault');
      mockSoapClient.call.mockRejectedValue(soapError);
      
      await expect(adapter.getPortfolios()).rejects.toThrow();
    });

    it('should handle rate limit errors', async () => {
      mockRateLimiter.acquire.mockRejectedValue(new Error('Rate limit exceeded'));
      
      await expect(adapter.getPortfolios()).rejects.toThrow();
    });
  });

  describe('Event Emissions', () => {
    it('should emit connected event', async () => {
      mockSoapClient.initialize.mockResolvedValue(undefined);
      
      const connectedSpy = jest.fn();
      adapter.on('connected', connectedSpy);
      
      await adapter.connect();
      
      expect(connectedSpy).toHaveBeenCalled();
    });

    it('should emit disconnected event', async () => {
      mockSoapClient.initialize.mockResolvedValue(undefined);
      mockSoapClient.close.mockResolvedValue(undefined);
      
      const disconnectedSpy = jest.fn();
      adapter.on('disconnected', disconnectedSpy);
      
      await adapter.connect();
      await adapter.disconnect();
      
      expect(disconnectedSpy).toHaveBeenCalled();
    });
  });
});