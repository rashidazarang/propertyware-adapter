/**
 * Basic usage example for PropertyWare Adapter
 */

import { PropertyWareAdapter } from '../src';

async function main() {
  // Initialize adapter with credentials
  const adapter = new PropertyWareAdapter({
    username: process.env.PW_USERNAME || 'your-username',
    password: process.env.PW_PASSWORD || 'your-password',
    url: process.env.PW_URL || 'https://api.propertyware.com',
    wsdl: process.env.PW_WSDL || 'https://api.propertyware.com/services?wsdl',
    options: {
      rateLimit: 2, // 2 requests per second
      retryAttempts: 3,
      timeout: 30000
    }
  });

  try {
    // Connect to PropertyWare
    console.log('Connecting to PropertyWare...');
    await adapter.connect();
    console.log('Connected successfully!\n');

    // Example 1: Get all portfolios
    console.log('Fetching portfolios...');
    const portfolios = await adapter.getPortfolios();
    console.log(`Found ${portfolios.length} portfolios`);
    
    if (portfolios.length > 0) {
      console.log(`First portfolio: ${portfolios[0].name} (ID: ${portfolios[0].id})\n`);
      
      // Example 2: Get buildings for the first portfolio
      console.log(`Fetching buildings for portfolio ${portfolios[0].id}...`);
      const buildings = await adapter.getBuildings(portfolios[0].id);
      console.log(`Found ${buildings.length} buildings\n`);

      // Example 3: Get open work orders for the portfolio
      console.log('Fetching open work orders...');
      const workOrders = await adapter.getWorkOrders({
        portfolioId: portfolios[0].id,
        status: 'Open'
      });
      console.log(`Found ${workOrders.length} open work orders\n`);

      // Example 4: Create a new work order
      if (buildings.length > 0) {
        console.log('Creating a test work order...');
        const newWorkOrder = await adapter.createWorkOrder({
          portfolioId: portfolios[0].id,
          buildingId: buildings[0].id,
          type: 'Maintenance',
          priority: 'Medium',
          status: 'Open',
          description: 'Test work order from PropertyWare Adapter'
        });
        console.log(`Created work order ID: ${newWorkOrder.id}\n`);

        // Example 5: Update the work order
        console.log('Updating work order status...');
        const updatedWorkOrder = await adapter.updateWorkOrder(newWorkOrder.id, {
          status: 'In Progress',
          notes: 'Work has begun'
        });
        console.log(`Updated work order status to: ${updatedWorkOrder.status}\n`);
      }

      // Example 6: Get leases expiring in the next 90 days
      console.log('Checking for expiring leases...');
      const expiringLeases = await adapter.getLeases({
        portfolioId: portfolios[0].id,
        expiresWithin: 90
      });
      console.log(`Found ${expiringLeases.length} leases expiring in the next 90 days\n`);
    }

    // Example 7: Event handling
    adapter.on('request', (data) => {
      console.log(`SOAP Request ID: ${data.eid}`);
    });

    adapter.on('response', (data) => {
      console.log(`SOAP Response ID: ${data.eid}`);
    });

    adapter.on('error', (data) => {
      console.error(`SOAP Error: ${data.error.message}`);
    });

  } catch (error: any) {
    console.error('Error:', error.message);
    if (error.code) {
      console.error('Error Code:', error.code);
    }
    if (error.details) {
      console.error('Details:', error.details);
    }
  } finally {
    // Clean up
    console.log('Disconnecting...');
    await adapter.disconnect();
    console.log('Disconnected');
  }
}

// Run the example
main().catch(console.error);