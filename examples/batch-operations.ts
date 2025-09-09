/**
 * Batch operations example for PropertyWare Adapter
 */

import { PropertyWareAdapter, WorkOrder } from '../src';

async function main() {
  const adapter = new PropertyWareAdapter({
    username: process.env.PW_USERNAME || 'your-username',
    password: process.env.PW_PASSWORD || 'your-password',
    url: process.env.PW_URL || 'https://api.propertyware.com',
    wsdl: process.env.PW_WSDL || 'https://api.propertyware.com/services?wsdl',
    options: {
      rateLimit: 2,
      batchSize: 50 // Process 50 items at a time
    }
  });

  try {
    await adapter.connect();
    console.log('Connected to PropertyWare\n');

    // Example: Batch fetch work orders from multiple portfolios
    const portfolioIds = ['4550688770', '4550688772', '4550688774'];
    
    console.log(`Fetching work orders from ${portfolioIds.length} portfolios...`);
    const startTime = Date.now();
    
    const workOrders = await adapter.getWorkOrders({
      portfolioIds,
      status: ['Open', 'In Progress'],
      dateFrom: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
    });
    
    const fetchTime = Date.now() - startTime;
    console.log(`Fetched ${workOrders.length} work orders in ${fetchTime}ms\n`);

    // Example: Batch update work orders
    if (workOrders.length > 0) {
      console.log('Preparing batch updates...');
      
      // Group work orders by priority for batch updates
      const highPriorityWOs = workOrders.filter(wo => wo.priority === 'High');
      const mediumPriorityWOs = workOrders.filter(wo => wo.priority === 'Medium');
      
      // Update high priority work orders
      if (highPriorityWOs.length > 0) {
        console.log(`Updating ${highPriorityWOs.length} high priority work orders...`);
        
        const updates = highPriorityWOs.map(wo => ({
          id: wo.id,
          data: {
            status: 'In Progress',
            notes: 'Prioritized for immediate attention'
          }
        }));
        
        const updateStartTime = Date.now();
        await adapter.batchUpdateWorkOrders(updates);
        const updateTime = Date.now() - updateStartTime;
        
        console.log(`Updated ${updates.length} work orders in ${updateTime}ms`);
        console.log(`Average time per update: ${(updateTime / updates.length).toFixed(2)}ms\n`);
      }

      // Example: Process work orders in chunks
      console.log('Processing work orders in chunks...');
      const chunkSize = 10;
      const chunks = [];
      
      for (let i = 0; i < workOrders.length; i += chunkSize) {
        chunks.push(workOrders.slice(i, i + chunkSize));
      }
      
      console.log(`Split ${workOrders.length} work orders into ${chunks.length} chunks`);
      
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        console.log(`Processing chunk ${i + 1}/${chunks.length} (${chunk.length} items)...`);
        
        // Simulate processing each chunk
        for (const wo of chunk) {
          // Your processing logic here
          // For example: validate, enrich, sync to another system
        }
        
        // Respect rate limits between chunks
        if (i < chunks.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
      console.log('Chunk processing complete\n');
    }

    // Example: Parallel fetching with rate limiting
    console.log('Fetching detailed information in parallel...');
    const portfolios = await adapter.getPortfolios({ limit: 5 });
    
    const detailPromises = portfolios.map(async (portfolio) => {
      const [buildings, workOrders, leases] = await Promise.all([
        adapter.getBuildings(portfolio.id),
        adapter.getWorkOrders({ 
          portfolioId: portfolio.id, 
          status: 'Open' 
        }),
        adapter.getLeases({ 
          portfolioId: portfolio.id,
          expiresWithin: 30 
        })
      ]);
      
      return {
        portfolio: portfolio.name,
        buildings: buildings.length,
        openWorkOrders: workOrders.length,
        expiringLeases: leases.length
      };
    });
    
    const results = await Promise.all(detailPromises);
    
    console.log('Portfolio Summary:');
    results.forEach(result => {
      console.log(`- ${result.portfolio}:`);
      console.log(`  Buildings: ${result.buildings}`);
      console.log(`  Open Work Orders: ${result.openWorkOrders}`);
      console.log(`  Expiring Leases: ${result.expiringLeases}`);
    });

  } catch (error: any) {
    console.error('Error:', error.message);
  } finally {
    await adapter.disconnect();
    console.log('\nDisconnected');
  }
}

main().catch(console.error);