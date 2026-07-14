import { getBillingHistoryByCustomerId, getCustomerById } from '../db/queries.js';

export const schema = {
  name: 'getBillingHistory',
  description: 'Retrieve the billing history (up to the last 5 bills) for a specific customer. Useful to see if they have pending or failed payments.',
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
 * Handler for getBillingHistory tool.
 * @param {object} args 
 * @param {number|string} args.customerId 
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

    const bills = await getBillingHistoryByCustomerId(cid);
    return {
      customerId: cid,
      name: customer.name,
      bills: bills.map(b => ({
        id: b.id,
        amount: parseFloat(b.amount),
        billedOn: b.billed_on,
        status: b.status
      }))
    };
  } catch (error) {
    console.error("Error in getBillingHistory handler:", error);
    return { error: 'Failed to retrieve billing history due to a database error.' };
  }
}
