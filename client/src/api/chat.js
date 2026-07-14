export const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

/**
 * Fetch all mock customers from the backend.
 * @returns {Promise<Array>} List of customers
 */
export async function fetchCustomers() {
  const response = await fetch(`${BASE_URL}/customers`);
  if (!response.ok) {
    throw new Error('Failed to fetch customers');
  }
  return await response.json();
}

/**
 * Create a new conversation session for a given customer.
 * @param {number} customerId 
 * @returns {Promise<object>} Conversation object { id, customer_id, started_at }
 */
export async function startConversation(customerId) {
  const response = await fetch(`${BASE_URL}/customers/${customerId}/conversation`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  });
  if (!response.ok) {
    throw new Error('Failed to start conversation');
  }
  return await response.json();
}

/**
 * Fetch live billing account status for a customer.
 * @param {number} customerId
 * @returns {Promise<object|null>} Account profile
 */
export async function fetchAccountStatus(customerId) {
  const response = await fetch(`${BASE_URL}/customers/${customerId}/account`);
  if (!response.ok) {
    throw new Error('Failed to fetch account status');
  }
  return await response.json();
}

/**
 * Send a user message to the agentic assistant.
 * @param {object} params
 * @param {number} params.conversationId
 * @param {number} params.customerId
 * @param {string} params.message
 * @returns {Promise<{reply: string, steps: Array}>} Assistant response and intermediate steps
 */
export async function sendChatMessage({ conversationId, customerId, message }) {
  const response = await fetch(`${BASE_URL}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ conversationId, customerId, message })
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to send message');
  }
  return await response.json();
}
