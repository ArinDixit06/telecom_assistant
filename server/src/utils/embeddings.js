import { pipeline } from '@xenova/transformers';

let extractor = null;

/**
 * Generates a 384-dimensional embedding vector for the given text.
 * Uses the local all-MiniLM-L6-v2 model via Xenova transformers.
 * @param {string} text 
 * @returns {Promise<number[]>} Array of 384 numbers representing the embedding
 */
export async function getEmbedding(text) {
  try {
    if (!extractor) {
      // Load the feature extraction pipeline with all-MiniLM-L6-v2
      extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    }
    
    // Perform inference
    const output = await extractor(text, { pooling: 'mean', normalize: true });
    
    // Output data is a Float32Array, convert it to a standard JS Array
    const embedding = Array.from(output.data);
    
    if (embedding.length !== 384) {
      throw new Error(`Expected embedding length of 384, but got ${embedding.length}`);
    }
    
    return embedding;
  } catch (error) {
    console.error("Error generating embedding:", error);
    throw error;
  }
}
