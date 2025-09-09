/**
 * Rate limiter implementation for PropertyWare API
 * Ensures compliance with API rate limits (default: 2 requests per second)
 */

export class RateLimiter {
  private readonly maxRequests: number;
  private readonly interval: number;
  private queue: Array<() => void> = [];
  private activeRequests = 0;
  private lastRequestTime = 0;

  constructor(requestsPerSecond: number = 2) {
    this.maxRequests = requestsPerSecond;
    this.interval = 1000 / requestsPerSecond; // milliseconds between requests
  }

  /**
   * Acquire a slot for making a request
   * Returns a promise that resolves when it's safe to make the request
   */
  async acquire(): Promise<void> {
    return new Promise((resolve) => {
      const attemptRequest = () => {
        const now = Date.now();
        const timeSinceLastRequest = now - this.lastRequestTime;

        if (timeSinceLastRequest >= this.interval) {
          this.lastRequestTime = now;
          this.activeRequests++;
          
          // Schedule cleanup
          setTimeout(() => {
            this.activeRequests--;
            this.processQueue();
          }, this.interval);
          
          resolve();
        } else {
          // Need to wait before making request
          const delay = this.interval - timeSinceLastRequest;
          setTimeout(() => {
            this.lastRequestTime = Date.now();
            this.activeRequests++;
            
            // Schedule cleanup
            setTimeout(() => {
              this.activeRequests--;
              this.processQueue();
            }, this.interval);
            
            resolve();
          }, delay);
        }
      };

      if (this.activeRequests < this.maxRequests) {
        attemptRequest();
      } else {
        // Queue this request
        this.queue.push(attemptRequest);
      }
    });
  }

  /**
   * Process queued requests
   */
  private processQueue(): void {
    if (this.queue.length > 0 && this.activeRequests < this.maxRequests) {
      const next = this.queue.shift();
      if (next) {
        next();
      }
    }
  }

  /**
   * Get current queue size
   */
  getQueueSize(): number {
    return this.queue.length;
  }

  /**
   * Clear the queue (useful for cleanup)
   */
  clearQueue(): void {
    this.queue = [];
  }

  /**
   * Check if rate limiter is currently blocking
   */
  isBlocking(): boolean {
    return this.activeRequests >= this.maxRequests;
  }
}