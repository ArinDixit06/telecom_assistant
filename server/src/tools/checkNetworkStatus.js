import { getNetworkIncidentsByPincode } from '../db/queries.js';

export const schema = {
  name: 'checkNetworkStatus',
  description: 'Check for any active network outages or technical incidents in a specific area by pincode.',
  parameters: {
    type: 'OBJECT',
    properties: {
      pincode: {
        type: 'STRING',
        description: 'The 6-digit postal code / pincode of the area to check.'
      }
    },
    required: ['pincode']
  }
};

/**
 * Handler for checkNetworkStatus tool.
 * @param {object} args
 * @param {string} args.pincode
 */
export async function handler({ pincode }) {
  if (!pincode) {
    return { error: 'Pincode is required.' };
  }

  const cleanPincode = pincode.toString().trim();

  try {
    const incidents = await getNetworkIncidentsByPincode(cleanPincode);
    return {
      pincode: cleanPincode,
      hasActiveIncident: incidents.length > 0,
      incidents: incidents.map(i => ({
        id: i.id,
        description: i.description,
        severity: i.severity,
        startedAt: i.started_at
      }))
    };
  } catch (error) {
    console.error("Error in checkNetworkStatus handler:", error);
    return { error: 'Failed to check network status due to a database error.' };
  }
}
