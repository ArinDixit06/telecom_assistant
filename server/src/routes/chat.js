import express from 'express';
import { runOrchestrator } from '../llm/orchestrator.js';

const router = express.Router();

/**
 * POST /api/chat
 * Streams the reasoning trail (tool calls) as SSE, followed by the final reply.
 */
router.post('/', async (req, res) => {
  const { conversationId, customerId, message, userMessage } = req.body;
  const msgText = message || userMessage;

  if (!conversationId) {
    return res.status(400).json({ error: 'Missing conversationId.' });
  }
  if (!customerId) {
    return res.status(400).json({ error: 'Missing customerId.' });
  }
  if (!msgText || !msgText.trim()) {
    return res.status(400).json({ error: 'Missing message content.' });
  }

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders(); // Establish stream immediately

  try {
    const result = await runOrchestrator({
      conversationId: parseInt(conversationId, 10),
      customerId: parseInt(customerId, 10),
      userMessage: msgText,
      // SSE callback triggered on every tool call execution
      onStep: (step) => {
        res.write(`data: ${JSON.stringify({ type: 'step', step })}\n\n`);
      }
    });

    // Write final result chunk and end stream
    res.write(`data: ${JSON.stringify({ type: 'result', reply: result.reply, steps: result.steps, dataCards: result.dataCards })}\n\n`);
    res.end();
  } catch (error) {
    console.error("Error in POST /api/chat orchestrator run:", error);
    res.write(`data: ${JSON.stringify({ type: 'error', error: error.message || 'An error occurred during agent execution.' })}\n\n`);
    res.end();
  }
});

export default router;
