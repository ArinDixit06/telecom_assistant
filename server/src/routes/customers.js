import express from 'express';
import { getCustomers, createConversation, getAccountByCustomerId } from '../db/queries.js';

const router = express.Router();

/**
 * GET /api/customers
 * Returns all mock customers in the system for the frontend selector.
 */
router.get('/', async (req, res) => {
  try {
    const list = await getCustomers();
    res.json(list);
  } catch (error) {
    console.error("Error in GET /api/customers:", error);
    res.status(500).json({ error: 'Failed to retrieve mock customers from database.' });
  }
});

/**
 * POST /api/customers/:id/conversation
 * Initializes a new conversation for a specific customer.
 */
router.post('/:id/conversation', async (req, res) => {
  const customerId = parseInt(req.params.id, 10);
  if (isNaN(customerId)) {
    return res.status(400).json({ error: 'Invalid customerId. Must be an integer.' });
  }

  try {
    const convo = await createConversation(customerId);
    res.json(convo);
  } catch (error) {
    console.error(`Error creating conversation for customer ${customerId}:`, error);
    res.status(500).json({ error: 'Failed to initialize conversation.' });
  }
});

/**
 * GET /api/customers/:id/account
 * Returns the current billing account status for the given customer.
 */
router.get('/:id/account', async (req, res) => {
  const customerId = parseInt(req.params.id, 10);
  if (isNaN(customerId)) {
    return res.status(400).json({ error: 'Invalid customerId. Must be an integer.' });
  }

  try {
    const account = await getAccountByCustomerId(customerId);
    if (!account) {
      return res.json(null);
    }
    res.json({
      id: account.id,
      customerId: account.customer_id,
      balance: parseFloat(account.balance),
      status: account.status,
      planRenewalDate: account.plan_renewal_date
    });
  } catch (error) {
    console.error(`Error retrieving account details for customer ${customerId}:`, error);
    res.status(500).json({ error: 'Failed to retrieve billing account details.' });
  }
});

export default router;
