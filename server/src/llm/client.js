import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

// Fallback chain of free models on OpenRouter
const FALLBACK_MODELS = [
  'openrouter/free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'google/gemma-2-9b-it:free',
  'mistralai/mistral-7b-instruct:free'
];

/**
 * Call OpenRouter with fallback models.
 * @param {Array} messages - Message history
 * @param {Array} [tools] - Optional tool schemas
 * @returns {Promise<Object>} The API response message object
 */
export async function callLLM(messages, tools = []) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not set in the environment variables.");
  }

  let lastError = null;

  for (const model of FALLBACK_MODELS) {
    console.log(`[LLM] Attempting model: ${model}`);
    try {
      const requestBody = {
        model: model,
        messages: messages,
      };

      if (tools && tools.length > 0) {
        // Format tools into OpenAI type format
        requestBody.tools = tools.map(t => ({
          type: 'function',
          function: {
            name: t.name,
            description: t.description,
            parameters: {
              type: 'object',
              properties: Object.entries(t.parameters.properties).reduce((acc, [key, val]) => {
                acc[key] = {
                  type: val.type.toLowerCase(),
                  description: val.description
                };
                return acc;
              }, {}),
              required: t.parameters.required
            }
          }
        }));
      }

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://github.com/google-deepmind/talenthack',
          'X-Title': 'Telecom AI Ops Assistant',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenRouter Error (${response.status}): ${errorText}`);
      }

      const data = await response.json();
      
      if (!data.choices || data.choices.length === 0) {
        throw new Error("OpenRouter completions returned empty choices list.");
      }

      const responseMessage = data.choices[0].message;
      console.log(`[LLM] Success with model: ${model}`);
      return responseMessage;

    } catch (error) {
      console.warn(`[LLM] Model ${model} failed: ${error.message}`);
      lastError = error;
      // Loop continues to next model
    }
  }

  throw new Error(`All models in the OpenRouter fallback chain failed. Last error: ${lastError?.message}`);
}
