import { createTicket, getCustomerById } from '../db/queries.js';

export const schema = {
  name: 'raiseTicket',
  description: 'Raise a new technical or billing support ticket for a customer when their issue cannot be immediately resolved or requires human agent intervention.',
  parameters: {
    type: 'OBJECT',
    properties: {
      customerId: {
        type: 'INTEGER',
        description: 'The unique ID of the customer.'
      },
      issue: {
        type: 'STRING',
        description: 'A clear, concise summary of the issue or dispute raised by the customer.'
      }
    },
    required: ['customerId', 'issue']
  }
};

/**
 * Handler for raiseTicket tool.
 * @param {object} args
 * @param {number|string} args.customerId
 * @param {string} args.issue
 */
export async function handler({ customerId, issue }) {
  const cid = parseInt(customerId, 10);
  if (isNaN(cid)) {
    return { error: 'Invalid customerId. It must be an integer.' };
  }

  if (!issue || !issue.trim()) {
    return { error: 'An issue description is required to raise a ticket.' };
  }

  try {
    const customer = await getCustomerById(cid);
    if (!customer) {
      return { error: `Customer with ID ${cid} not found.` };
    }

    const ticket = await createTicket(cid, issue.trim());
    return {
      ticketId: ticket.id,
      customerId: ticket.customer_id,
      customerName: customer.name,
      issue: ticket.issue,
      status: ticket.status,
      createdAt: ticket.created_at,
      message: 'Support ticket has been successfully created.'
    };
  } catch (error) {
    console.error("Error in raiseTicket handler:", error);
    return { error: 'Failed to raise ticket due to a database error.' };
  }
}
