import { query } from './client.js';

// Get all customers for the UI selector
export async function getCustomers() {
  const res = await query('SELECT id, name, phone, plan, pincode FROM customers ORDER BY id ASC');
  return res.rows;
}

// Get customer by ID
export async function getCustomerById(id) {
  const res = await query('SELECT id, name, phone, plan, pincode FROM customers WHERE id = $1', [id]);
  return res.rows[0];
}

// Get account status by customer ID
export async function getAccountByCustomerId(customerId) {
  const res = await query(
    'SELECT id, customer_id, balance, status, plan_renewal_date::text as plan_renewal_date FROM accounts WHERE customer_id = $1',
    [customerId]
  );
  return res.rows[0];
}

// Get billing history by customer ID (last 5 entries)
export async function getBillingHistoryByCustomerId(customerId) {
  const res = await query(
    'SELECT id, customer_id, amount, billed_on::text as billed_on, status FROM billing_history WHERE customer_id = $1 ORDER BY billed_on DESC LIMIT 5',
    [customerId]
  );
  return res.rows;
}

// Check active network incidents by pincode
export async function getNetworkIncidentsByPincode(pincode) {
  const res = await query(
    'SELECT id, pincode, description, severity, started_at, resolved_at FROM network_incidents WHERE pincode = $1 AND resolved_at IS NULL ORDER BY started_at DESC',
    [pincode]
  );
  return res.rows;
}

// Raise ticket for customer
export async function createTicket(customerId, issue) {
  const res = await query(
    'INSERT INTO tickets (customer_id, issue, status, created_at) VALUES ($1, $2, \'open\', NOW()) RETURNING id, customer_id, issue, status, created_at',
    [customerId, issue]
  );
  return res.rows[0];
}

// Create a new conversation
export async function createConversation(customerId) {
  const res = await query(
    'INSERT INTO conversations (customer_id, started_at) VALUES ($1, NOW()) RETURNING id, customer_id, started_at',
    [customerId]
  );
  return res.rows[0];
}

// Get message history for a conversation
export async function getConversationMessages(conversationId) {
  const res = await query(
    'SELECT id, conversation_id, role, content, tool_name, tool_input, tool_output, created_at FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC, id ASC',
    [conversationId]
  );
  return res.rows;
}

// Add message to conversation
export async function createMessage(conversationId, role, content, toolName = null, toolInput = null, toolOutput = null) {
  const res = await query(
    `INSERT INTO messages (conversation_id, role, content, tool_name, tool_input, tool_output, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW())
     RETURNING id, conversation_id, role, content, tool_name, tool_input, tool_output, created_at`,
    [
      conversationId,
      role,
      content,
      toolName,
      toolInput ? JSON.stringify(toolInput) : null,
      toolOutput ? JSON.stringify(toolOutput) : null
    ]
  );
  return res.rows[0];
}

// Cosine similarity search using pgvector operator <=>
export async function searchKBArticles(embeddingVectorString, limit = 3) {
  // pgvector <=> calculates cosine distance, so order by <=> ASC gives closest matches
  const res = await query(
    `SELECT id, title, content, 1 - (embedding <=> $1::vector) AS similarity 
     FROM kb_articles 
     ORDER BY embedding <=> $1::vector 
     LIMIT $2`,
    [embeddingVectorString, limit]
  );
  return res.rows;
}
