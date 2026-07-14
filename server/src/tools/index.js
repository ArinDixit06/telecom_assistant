import * as getAccountStatus from './getAccountStatus.js';
import * as getBillingHistory from './getBillingHistory.js';
import * as checkNetworkStatus from './checkNetworkStatus.js';
import * as raiseTicket from './raiseTicket.js';
import * as searchKnowledgeBase from './searchKnowledgeBase.js';

export const tools = {
  getAccountStatus,
  getBillingHistory,
  checkNetworkStatus,
  raiseTicket,
  searchKnowledgeBase
};

/**
 * Returns schemas of all registered tools formatted for LLM registration.
 */
export function getToolSchemas() {
  return Object.values(tools).map(t => t.schema);
}

/**
 * Executes a tool by name with the given arguments.
 * @param {string} name 
 * @param {object} args 
 * @returns {Promise<any>} Tool execution result
 */
export async function executeTool(name, args) {
  const tool = tools[name];
  if (!tool) {
    throw new Error(`Tool "${name}" is not registered.`);
  }
  return await tool.handler(args);
}
