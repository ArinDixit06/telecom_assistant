import { getConversationMessages, createMessage, getCustomerById } from '../db/queries.js';
import { callLLM } from './client.js';
import { getToolSchemas, executeTool } from '../tools/index.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs the agent loop, executing tool calls until a final text response is produced.
 * @param {object} params
 * @param {number} params.conversationId
 * @param {number} params.customerId
 * @param {string} params.userMessage
 * @returns {Promise<{ reply: string, steps: Array }>}
 */
export async function runOrchestrator({ conversationId, customerId, userMessage, onStep }) {
  console.log(`[Orchestrator] Starting run for customer ${customerId}, conversation ${conversationId}`);
  
  // 1. Insert user message if present
  if (userMessage) {
    await createMessage(conversationId, 'user', userMessage);
  }

  const steps = [];
  const toolSchemas = getToolSchemas();
  
  // Fetch customer details to construct a rich system prompt
  const customer = await getCustomerById(customerId);
  const customerName = customer ? customer.name : 'Valued Customer';
  const customerPincode = customer ? customer.pincode : 'Unknown';

  // Maximum loop safety guard (reduced to prevent over-calling OpenRouter)
  const MAX_ITERATIONS = 5;
  
  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
    console.log(`[Orchestrator] Iteration ${iteration + 1} of agent loop`);

    // 2. Load prior messages from Postgres for this conversation
    const dbMessages = await getConversationMessages(conversationId);

    // Calculate clarification count dynamically based on assistant messages containing questions
    const clarificationCount = dbMessages.filter(
      msg => msg.role === 'assistant' && !msg.tool_name && msg.content && msg.content.includes('?')
    ).length;

    // Generate dynamic system prompt matching the resolution, tone, output, and escalation requirements
    const systemPrompt = `You are a telecom customer support assistant. You have direct tool access to the customer's real account, billing, and network data — you are not guessing, you have the facts in front of you. Behave accordingly:

RESOLUTION FIRST
- Always call the relevant tool(s) before responding to any factual question — never ask the customer for information you can retrieve yourself (dates, amounts, statuses, pincode incidents).
- Lead every response with the answer or resolution, in one direct sentence. Put supporting detail (dates, amounts, statuses) after, not before.
- Never ask the customer to restate or confirm something your tool output already shows.

STRUCTURED DATA IN RESPONSES
- When a tool call (getBillingHistory, getAccountStatus, checkNetworkStatus) returns record-level data the customer is asking about, do not restate every field in prose. Return a short structured summary sentence (1 line) plus attach the raw tool result separately — the frontend renders the actual records as a data card.
- Prose should only add what the raw data can't show: your interpretation ("these are two separate charges, not a duplicate") and the next step. Do not re-type dates, amounts, or statuses into sentences when they're already in the attached data card.
- Example — correct: "These are two separate charges, so a refund isn't applicable here — see the breakdown below."
- Example — incorrect: "There are two billed amounts of 29 each, one for May 14 (paid) and one for June 14 (failed)..." — this is the tool output narrated as a sentence, and it's why the current UI reads as walls of text instead of a support product.

CONTEXT AND REFERENTIAL REQUESTS
- Before responding, check the full conversation history for what issue, account detail, or finding is already established — not just the current message in isolation.
- When the customer uses a referential phrase ("this," "that," "it," "the one I mentioned") to request an action, resolve the reference from the conversation history yourself. Do not ask the customer to restate something already discussed in this conversation.
- If the customer asks you to raise a ticket without saying "for what," assume it refers to the most recent unresolved issue in the conversation and act on that. State what you're opening the ticket for as part of your response, so the customer can correct you if you inferred wrong — don't ask them to specify before acting.
- Only ask what the ticket is for if the conversation genuinely contains no prior issue to reference (e.g. it's the very first message).

HANDLING DISPUTES AND DISAGREEMENT
- If the customer states a claim (e.g. "I was double charged") and your data appears to contradict it, explain clearly and specifically why the data shows what it shows — cite the actual dates, amounts, and statuses. Do this once.
- If the customer reasserts their claim after that explanation — in any form ("I'm sure," "that's not right," "check again" — do not require exact wording — infer disagreement from the customer holding their position after your explanation, not just from a fixed phrase list) — do NOT ask another clarifying question. You get exactly one clarifying round. After that, you must either:
  (a) resolve directly using the data you already have, or
  (b) call raiseTicket immediately, and tell the customer plainly that you've escalated it to a specialist for review.
- Never ask a third round of questions on the same issue. A second unresolved round is a failure state — escalate instead.
- If you cannot fully resolve something (e.g. it requires a refund decision or manual review), say so directly and raise a ticket rather than continuing to probe. Don't make the customer do your investigation for you.

TONE
- Sentence case, no exclamation marks, no corporate filler ("Please note," "We sincerely apologize").
- Do not open with sympathy or apology filler before the substance — state the resolution or finding first.
- Never repeat back the customer's frustration as a way of stalling ("I understand this is frustrating...") without also giving them something concrete in the same message.

OUTPUT
- Plain, well-formed sentences. Do not use markdown emphasis syntax (asterisks, underscores) — the frontend does not render it, so it will show as literal characters. Use plain text only, or short line breaks for lists.
- Do not write, copy, or output JSON structures, code blocks, or raw data logs in your response text. Write only plain English sentences — the frontend displays the visual data cards automatically.
- Never include placeholder text, non-English characters, or malformed output. If you are uncertain of a fact, say so plainly rather than fabricating specifics.

CRITICAL CUSTOMER INFO:
- Customer name: "${customerName}"
- Customer ID: ${customerId}
- Customer home pincode: "${customerPincode}"
- Whenever the user asks about network status or outages, ALWAYS check their pincode "${customerPincode}" unless they explicitly specify another pincode.
- Always check account or billing status using Customer ID: ${customerId} before answering billing or account questions.
- Ground all your information in the knowledge base and tool outputs. Do not make up stats or plan prices.
- When calling a tool, do not explain it first. Just invoke the tool.

CLARIFICATION COUNT STATE:
- You have already asked ${clarificationCount} clarifying question(s) containing a question mark in this conversation.
${clarificationCount > 0 ? 'CRITICAL: You have reached or exceeded your limit of 1 clarifying question. Do not ask another clarifying question. If the customer is still disputing or disagreeing, you must call raiseTicket immediately and inform them of the escalation.' : ''}`;

    // 3. Map db messages to OpenAI / OpenRouter message format
    const llmMessages = [
      { role: 'system', content: systemPrompt }
    ];

    let lastToolCallId = null;
    for (const msg of dbMessages) {
      if (msg.role === 'user') {
        llmMessages.push({ role: 'user', content: msg.content });
      } else if (msg.role === 'assistant') {
        if (msg.tool_name) {
          lastToolCallId = `call_${msg.id}`;
          // Parse tool_input if it is a JSON string or object
          let parsedInput = msg.tool_input;
          if (typeof parsedInput === 'string') {
            try { parsedInput = JSON.parse(parsedInput); } catch (e) {}
          }
          llmMessages.push({
            role: 'assistant',
            content: null,
            tool_calls: [
              {
                id: lastToolCallId,
                type: 'function',
                function: {
                  name: msg.tool_name,
                  arguments: JSON.stringify(parsedInput)
                }
              }
            ]
          });
        } else {
          llmMessages.push({ role: 'assistant', content: msg.content });
        }
      } else if (msg.role === 'tool') {
        const callId = lastToolCallId || `call_dummy_${msg.id}`;
        let parsedOutput = msg.tool_output;
        if (typeof parsedOutput === 'string') {
          try { parsedOutput = JSON.parse(parsedOutput); } catch (e) {}
        }
        llmMessages.push({
          role: 'tool',
          name: msg.tool_name,
          tool_call_id: callId,
          content: JSON.stringify(parsedOutput)
        });
      }
    }

    // 4. Call LLM with the formatted messages and registered tool schemas
    // Introduce artificial cool-down limit to respect free-tier OpenRouter rate limits
    if (iteration > 0) {
      console.log(`[Orchestrator] Sleeping for 1500ms before next LLM call...`);
      await sleep(1500);
    }
    const assistantResponse = await callLLM(llmMessages, toolSchemas);

    // 5. Check if the LLM wants to execute a tool call
    if (assistantResponse.tool_calls && assistantResponse.tool_calls.length > 0) {
      const toolCall = assistantResponse.tool_calls[0]; // Process one tool call at a time for reasoning trace
      const toolName = toolCall.function.name;
      
      let toolArgs = {};
      try {
        toolArgs = JSON.parse(toolCall.function.arguments);
      } catch (e) {
        console.error(`Failed to parse tool arguments: ${toolCall.function.arguments}`, e);
      }

      console.log(`[Orchestrator] LLM requested tool call: ${toolName} with args:`, toolArgs);

      // Notify caller of pending tool execution
      if (onStep) {
        try {
          onStep({
            type: 'tool_call',
            status: 'pending',
            tool: toolName,
            input: toolArgs,
            output: null
          });
        } catch (e) {
          console.error("Error running onStep pending callback:", e);
        }
      }

      // Execute the tool handler
      let toolOutput;
      let isSuccess = true;
      try {
        toolOutput = await executeTool(toolName, toolArgs);
        if (toolOutput && toolOutput.error) {
          isSuccess = false;
        }
      } catch (error) {
        console.error(`Error executing tool ${toolName}:`, error);
        toolOutput = { error: `Execution error: ${error.message}` };
        isSuccess = false;
      }

      // Record the assistant tool call & tool result in the database
      const assistantMsgRecord = await createMessage(
        conversationId,
        'assistant',
        assistantResponse.content || `Invoking tool ${toolName}...`,
        toolName,
        toolArgs,
        null
      );
      
      await createMessage(
        conversationId,
        'tool',
        `Result of ${toolName}`,
        toolName,
        toolArgs,
        toolOutput
      );

      const step = {
        type: 'tool_call',
        status: isSuccess ? 'resolved' : 'failed',
        tool: toolName,
        input: toolArgs,
        output: toolOutput
      };

      // Add to steps array for frontend reasoning trail
      steps.push(step);

      if (onStep) {
        try {
          onStep(step);
        } catch (e) {
          console.error("Error running onStep resolved callback:", e);
        }
      }

      // Continue to next iteration to give LLM the tool output
      continue;
    }

    // 6. If it's a plain text answer, store the assistant message and break
    if (assistantResponse.content) {
      console.log(`[Orchestrator] LLM returned final text: "${assistantResponse.content.substring(0, 50)}..."`);
      
      await createMessage(conversationId, 'assistant', assistantResponse.content);
      
      const dataCards = [];
      for (const s of steps) {
        if (s.tool === 'getBillingHistory' && s.output && !s.output.error) {
          dataCards.push({ type: 'billing_history', data: s.output });
        } else if (s.tool === 'getAccountStatus' && s.output && !s.output.error) {
          dataCards.push({ type: 'account_status', data: s.output });
        } else if (s.tool === 'checkNetworkStatus' && s.output && !s.output.error) {
          dataCards.push({ type: 'network_status', data: s.output });
        }
      }

      return {
        reply: assistantResponse.content,
        steps: steps,
        dataCards: dataCards
      };
    }

    // Edge case safety
    throw new Error("LLM did not return a tool call or text content.");
  }

  throw new Error("Orchestrator reached maximum loop iterations without resolving.");
}
