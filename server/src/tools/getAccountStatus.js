import { getAccountByCustomerId, getCustomerById } from '../db/queries.js';

export const schema = {
  name: 'getAccountStatus',
  description: 'Get the current account status, plan name, outstanding balance, and plan renewal date for a customer.',
  parameters: {
    type: 'OBJECT',
    properties: {
      customerId: {
        type: 'INTEGER',
        description: 'The unique ID of the customer.'
      }
    },
    required: ['customerId']
  }
};

/**
 * Handler for getAccountStatus tool.
 * @param {object} args - Arguments passed by the LLM
 * @param {number|string} args.customerId - The customer ID
 */
export async function handler({ customerId }) {
  const cid = parseInt(customerId, 10);
  if (isNaN(cid)) {
    return { error: 'Invalid customerId. It must be an integer.' };
  }
  
  try {
    const customer = await getCustomerById(cid);
    if (!customer) {
      return { error: `Customer with ID ${cid} not found.` };
    }

    const account = await getAccountByCustomerId(cid);
    if (!account) {
      return {
        customerId: cid,
        name: customer.name,
        phone: customer.phone,
        plan: customer.plan,
        pincode: customer.pincode,
        account: null,
        message: 'No active account status found for this customer.'
      };
    }

    return {
      customerId: cid,
      name: customer.name,
      phone: customer.phone,
      pincode: customer.pincode,
      plan: customer.plan,
      balance: parseFloat(account.balance),
      status: account.status,
      planRenewalDate: account.plan_renewal_date
    };
  } catch (error) {
    console.error("Error in getAccountStatus handler:", error);
    return { error: 'Failed to retrieve account status due to a database error.' };
  }
}
