import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { getEmbedding } from '../src/utils/embeddings.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from server directory
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.error("CRITICAL: DATABASE_URL not found in environment.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// Seed data definition
const customers = [
  { name: 'Amit Sharma', phone: '9876543210', plan: '5G Unlimited Premium', pincode: '110001' },
  { name: 'Priya Patel', phone: '9812345678', plan: 'Fiber Broadband Basic', pincode: '400001' },
  { name: 'Rajesh Kumar', phone: '9922334455', plan: '5G Starter Pack', pincode: '560001' },
  { name: 'Sneha Reddy', phone: '9009009001', plan: 'Fiber Broadband Ultra', pincode: '600001' },
  { name: 'Vikram Singh', phone: '8888888888', plan: '5G Unlimited Premium', pincode: '110001' },
  { name: 'Ananya Sen', phone: '7777777777', plan: '5G Starter Pack', pincode: '400001' },
  { name: 'Rahul Bose', phone: '6666666666', plan: 'Fiber Broadband Ultra', pincode: '560001' },
  { name: 'Meera Nair', phone: '5555555555', plan: '5G Starter Pack', pincode: '600001' },
  { name: 'Rohan Das', phone: '4444444444', plan: '5G Unlimited Premium', pincode: '110001' },
  { name: 'Kavita Rao', phone: '3333333333', plan: 'Fiber Broadband Basic', pincode: '400001' }
];

const accounts = [
  { customerIndex: 0, balance: 0.00, status: 'active', renewalOffset: 15 },
  { customerIndex: 1, balance: 39.00, status: 'active', renewalOffset: 10 },
  { customerIndex: 2, balance: 58.00, status: 'overdue', renewalOffset: -2 }, // Overdue by 2 days
  { customerIndex: 3, balance: 0.00, status: 'active', renewalOffset: 25 },
  { customerIndex: 4, balance: 0.00, status: 'active', renewalOffset: 12 },
  { customerIndex: 5, balance: 29.00, status: 'suspended', renewalOffset: -10 }, // Suspended, 10 days past renewal
  { customerIndex: 6, balance: 0.00, status: 'active', renewalOffset: 28 },
  { customerIndex: 7, balance: 29.00, status: 'overdue', renewalOffset: -4 }, // Overdue by 4 days
  { customerIndex: 8, balance: 0.00, status: 'active', renewalOffset: 5 },
  { customerIndex: 9, balance: 78.00, status: 'suspended', renewalOffset: -15 } // Suspended, 15 days past renewal
];

const billingHistory = [
  // Amit Sharma
  { customerIndex: 0, amount: 79.00, offsetMonths: 1, status: 'paid' },
  { customerIndex: 0, amount: 79.00, offsetMonths: 2, status: 'paid' },
  // Priya Patel
  { customerIndex: 1, amount: 39.00, offsetMonths: 1, status: 'paid' },
  { customerIndex: 1, amount: 39.00, offsetMonths: 0, status: 'pending' }, // Current pending bill
  // Rajesh Kumar
  { customerIndex: 2, amount: 29.00, offsetMonths: 1, status: 'failed' },  // Failed payment led to overdue
  { customerIndex: 2, amount: 29.00, offsetMonths: 2, status: 'paid' },
  // Sneha Reddy
  { customerIndex: 3, amount: 99.00, offsetMonths: 1, status: 'paid' },
  { customerIndex: 3, amount: 99.00, offsetMonths: 2, status: 'paid' },
  // Vikram Singh
  { customerIndex: 4, amount: 79.00, offsetMonths: 1, status: 'paid' },
  // Ananya Sen
  { customerIndex: 5, amount: 29.00, offsetMonths: 1, status: 'failed' },  // Failed payment led to suspension
  { customerIndex: 5, amount: 29.00, offsetMonths: 2, status: 'paid' },
  // Rahul Bose
  { customerIndex: 6, amount: 99.00, offsetMonths: 1, status: 'paid' },
  // Meera Nair
  { customerIndex: 7, amount: 29.00, offsetMonths: 1, status: 'failed' },
  { customerIndex: 7, amount: 29.00, offsetMonths: 2, status: 'paid' },
  // Rohan Das
  { customerIndex: 8, amount: 79.00, offsetMonths: 1, status: 'paid' },
  // Kavita Rao
  { customerIndex: 9, amount: 39.00, offsetMonths: 1, status: 'failed' },
  { customerIndex: 9, amount: 39.00, offsetMonths: 2, status: 'failed' }   // Double failures, suspended
];

const networkIncidents = [
  {
    pincode: '110001',
    description: 'High-speed fiber cable cut due to metro construction. Technicians are working on-site to splice the fiber. Estimated resolution time is 3 hours.',
    severity: 'high',
    startedOffsetHours: -2
  },
  {
    pincode: '560001',
    description: 'Intermittent 5G cellular network degradation reported near Tech Park. Hardware repair is in progress. Estimated resolution is 12 hours.',
    severity: 'medium',
    startedOffsetHours: -5
  }
];

const kbArticles = [
  {
    title: 'How to dispute a double charge on your bill',
    content: 'If you notice a double charge or duplicate transaction on your billing history, do not worry. This usually happens due to payment gateway sync delays. Please raise a support ticket with the transaction IDs or billing date. Our billing team will verify it against the payment processor and refund the duplicate amount to your bank account or credit it as a balance to your next billing cycle within 3-5 business days.'
  },
  {
    title: 'What to do during a network outage',
    content: 'If your internet connection or cellular network is down, first check if there is an active incident in your area using your pincode. If an outage is active, our engineers are already working on the issue and service will be restored automatically. If no outage is listed, try restarting your Wi-Fi router or toggling flight mode on your mobile. If connection does not return, please raise a support ticket so a technician can investigate.'
  },
  {
    title: 'How to upgrade your plan',
    content: 'You can upgrade your data or broadband plan at any time. Upgrades are processed instantly. The additional cost will be prorated on your next bill. To request an upgrade, speak with our AI support assistant or use the plans section of the self-care app. Available plans include: 5G Unlimited Premium ($79/mo), Fiber Broadband Ultra ($99/mo), Fiber Broadband Basic ($39/mo), and 5G Starter Pack ($29/mo).'
  },
  {
    title: 'Understanding overdue and suspended account status',
    content: 'An account status becomes overdue if payment is not received within 5 days of the bill due date. A warning is sent, but service continues. If payment remains unpaid for 15 days, the status changes to suspended and services (broadband or outgoing calls/data) are blocked. To restore services, make a payment covering the full outstanding balance. Services are automatically re-activated within 30 minutes of payment confirmation.'
  },
  {
    title: 'How to report slow internet speeds',
    content: 'If your broadband or cellular speed is slower than expected, first check if you have exceeded your plan\'s high-speed data limit (Fair Usage Policy) for the billing cycle. For fiber broadband, run a speed test over an Ethernet cable directly connected to the router, as Wi-Fi interference can reduce speeds. If speeds remain below 50% of your plan capacity, please raise a support ticket for speed issues, and a support engineer will check the line quality.'
  },
  {
    title: 'Unrecognized roaming charges',
    content: 'National roaming is free on all plans. However, international roaming charges apply when using your mobile connection outside the country without an active international roaming pack. If you see unexpected roaming charges, check if you were near an international border or if international data roaming was enabled. If you believe there was a billing error, raise a ticket specifying the roaming dates and charges for our billing audit.'
  },
  {
    title: 'Setting up and configuring your Fiber Wi-Fi router',
    content: 'To configure your dual-band Fiber Wi-Fi router, ensure it is connected to the optical network terminal (ONT). Open a browser and navigate to 192.168.1.1. Log in with username "admin" and password "admin" (or the default password printed on the router sticker). Here, you can configure your 2.4GHz and 5GHz Wi-Fi names (SSID) and passwords. For optimal speeds, place the router in a central, elevated location away from thick concrete walls and metal objects.'
  },
  {
    title: 'Canceling your subscription or connection',
    content: 'We are sorry to see you go. To cancel your broadband or mobile subscription, all outstanding balances must be cleared. You can submit a disconnection request through the app or by raising a ticket. For broadband connections, a technician will visit your home within 3 days of request submission to retrieve the Wi-Fi router. Any security deposit paid will be refunded to your bank account within 14 business days.'
  },
  {
    title: '5G Unlimited Premium Plan details',
    content: 'The 5G Unlimited Premium Plan is priced at $79/month. It offers truly unlimited 5G/4G high-speed data with no speed caps or Fair Usage Policy throttling. It also includes 100GB of high-speed mobile hotspot data, unlimited local and national voice calls, 100 SMS/day, and complimentary access to premium streaming applications. This plan is ideal for heavy data users and streaming.'
  },
  {
    title: 'Fiber Broadband Basic Plan details',
    content: 'The Fiber Broadband Basic Plan is priced at $39/month. It offers unlimited broadband internet with speeds up to 100 Mbps (symmetric upload/download). It includes a complimentary dual-band Wi-Fi router, unlimited landline calls, and 24/7 technical support. It is best suited for small families, basic remote work, and HD streaming.'
  },
  {
    title: '5G Starter Pack details',
    content: 'The 5G Starter Pack is priced at $29/month. It includes 15GB of high-speed 5G/4G data per billing cycle. Once the 15GB limit is reached, speeds are throttled to 64 Kbps. The plan includes unlimited local and national voice calls and 100 SMS per day. It is an affordable plan tailored for light internet users and senior citizens.'
  },
  {
    title: 'Fiber Broadband Ultra Plan details',
    content: 'The Fiber Broadband Ultra Plan is priced at $99/month. It provides ultra-fast fiber internet with speeds up to 1 Gbps (symmetric upload/download). The plan includes a high-performance Wi-Fi 6 mesh router system for whole-home coverage, priority 24/7 customer service with a 4-hour technician visit guarantee, and optional static IP. It is ideal for gaming, 4K/8K streaming, and multi-user smart homes.'
  },
  {
    title: 'Payment failed but money deducted',
    content: 'If your payment was failed during checkout but the amount was deducted from your bank or card, do not panic. This is a common transaction synchronization issue between the gateway and the bank. The bank will automatically reconcile the transaction and refund the amount to your source account within 5 to 7 business days. You can retry the bill payment using a different card or method. If the refund is not received within 7 days, raise a ticket with your payment transaction ID.'
  }
];

async function seed() {
  console.log("Seeding database...");
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // 1. Insert Customers
    console.log("Inserting customers...");
    const customerIds = [];
    for (const cust of customers) {
      const res = await client.query(
        'INSERT INTO customers (name, phone, plan, pincode) VALUES ($1, $2, $3, $4) RETURNING id',
        [cust.name, cust.phone, cust.plan, cust.pincode]
      );
      customerIds.push(res.rows[0].id);
    }
    console.log(`Inserted ${customerIds.length} customers.`);

    // 2. Insert Accounts
    console.log("Inserting accounts...");
    for (const acc of accounts) {
      const custId = customerIds[acc.customerIndex];
      const renewalDate = new Date();
      renewalDate.setDate(renewalDate.getDate() + acc.renewalOffset);
      
      await client.query(
        'INSERT INTO accounts (customer_id, balance, status, plan_renewal_date) VALUES ($1, $2, $3, $4)',
        [custId, acc.balance, acc.status, renewalDate]
      );
    }
    console.log("Inserted accounts.");

    // 3. Insert Billing History
    console.log("Inserting billing history...");
    for (const bill of billingHistory) {
      const custId = customerIds[bill.customerIndex];
      const billedOn = new Date();
      billedOn.setMonth(billedOn.getMonth() - bill.offsetMonths);
      
      await client.query(
        'INSERT INTO billing_history (customer_id, amount, billed_on, status) VALUES ($1, $2, $3, $4)',
        [custId, bill.amount, billedOn, bill.status]
      );
    }
    console.log("Inserted billing history.");

    // 4. Insert Network Incidents
    console.log("Inserting network incidents...");
    for (const inc of networkIncidents) {
      const startedAt = new Date();
      startedAt.setHours(startedAt.getHours() + inc.startedOffsetHours);
      
      await client.query(
        'INSERT INTO network_incidents (pincode, description, severity, started_at) VALUES ($1, $2, $3, $4)',
        [inc.pincode, inc.description, inc.severity, startedAt]
      );
    }
    console.log("Inserted network incidents.");

    // 5. Insert KB Articles with embeddings generated locally
    console.log("Generating embeddings and inserting knowledge base articles (this may take a few seconds)...");
    for (const art of kbArticles) {
      console.log(`Generating embedding for: "${art.title}"`);
      const embedding = await getEmbedding(`${art.title}. ${art.content}`);
      const embeddingString = `[${embedding.join(',')}]`;
      
      await client.query(
        'INSERT INTO kb_articles (title, content, embedding) VALUES ($1, $2, $3::vector)',
        [art.title, art.content, embeddingString]
      );
    }
    console.log(`Inserted ${kbArticles.length} articles with embeddings.`);

    await client.query('COMMIT');
    console.log("Database seeded successfully!");
  } catch (error) {
    await client.query('ROLLBACK');
    console.error("Seeding failed, rolled back.", error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
