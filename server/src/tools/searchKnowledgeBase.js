import { searchKBArticles } from '../db/queries.js';
import { getEmbedding } from '../utils/embeddings.js';

export const schema = {
  name: 'searchKnowledgeBase',
  description: 'Search the telecom knowledge base for answers to common customer questions, such as billing dispute procedures, plan upgrades, connection cancellations, network troubleshooting, and Wi-Fi router setup.',
  parameters: {
    type: 'OBJECT',
    properties: {
      query: {
        type: 'STRING',
        description: 'The user query or search term to search the knowledge base for.'
      }
    },
    required: ['query']
  }
};

/**
 * Handler for searchKnowledgeBase tool.
 * @param {object} args
 * @param {string} args.query
 */
export async function handler({ query }) {
  if (!query || !query.trim()) {
    return { error: 'A search query is required.' };
  }

  const cleanQuery = query.trim();

  try {
    // Generate embedding for query
    const embedding = await getEmbedding(cleanQuery);
    const embeddingString = `[${embedding.join(',')}]`;

    // Query database using pgvector cosine distance operator (<=>)
    const results = await searchKBArticles(embeddingString, 3);

    return {
      query: cleanQuery,
      results: results.map(r => ({
        id: r.id,
        title: r.title,
        content: r.content,
        similarity: parseFloat(r.similarity)
      }))
    };
  } catch (error) {
    console.error("Error in searchKnowledgeBase handler:", error);
    return { error: 'Failed to search knowledge base due to an error generating query embeddings or executing database search.' };
  }
}
