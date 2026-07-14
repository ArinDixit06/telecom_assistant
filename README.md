# Telecom AI Ops Assistant

An agentic customer support and operations assistant for a telecom provider, featuring a live **reasoning trail** that streams the agent's tool execution steps as they resolve.

This application was developed as a hiring hackathon submission, implementing:
1. **Agentic Tool Calling**: The agent can inspect customer accounts, fetch billing records, verify localized network incidents, query a semantic knowledge base, and register support tickets directly in the database.
2. **Real-time Reasoning Trail**: Utilizes **Server-Sent Events (SSE)** to stream intermediate tool queries and JSON outputs to the frontend dynamically before rendering the final response.
3. **Local Vector Embeddings**: Uses `@xenova/transformers` with `all-MiniLM-L6-v2` locally inside Node.js to generate 384-dimensional semantic embeddings for the knowledge base—requiring zero external embedding API keys.
4. **Resilient LLM Routing**: Implements an OpenRouter API client that transparently falls back through a sequence of free-tier models (Nemotron Ultra -> Llama 3 -> Gemma 2 -> Qwen 2) if any model rate-limits or fails.

---

## 🛠️ Technology Stack

- **Backend**: Node.js + Express
- **Frontend**: React + Vite (Custom Glassmorphism Dark Mode UI)
- **Database**: Postgres on Neon, using the `pgvector` extension for cosine similarity searching
- **ORM**: Direct `pg` connection pool with parameterized SQL queries
- **Embeddings**: Local ONNX feature extraction (`all-MiniLM-L6-v2` - 384 dimensions)
- **LLM Access**: OpenRouter with fallback models chain

---

## 📁 Project Structure

```
/talenthack
  ├── /client                 # React frontend
  │     ├── /src
  │     │    ├── /api/chat.js       # Client API endpoints (CORS enabled)
  │     │    ├── /components
  │     │    │    ├── ChatWindow.jsx       # Chat chat logs + presets
  │     │    │    ├── ReasoningTrail.jsx   # Collapsible SSE tool trace log
  │     │    │    └── CustomerSelector.jsx # Impersonation selector & live DB cards
  │     │    ├── App.jsx            # Parent coordinator and layout
  │     │    └── index.css          # Premium Glassmorphism custom styling
  │     └── package.json
  │
  ├── /server                 # Express backend
  │     ├── /scripts
  │     │    ├── migrate.js         # Schema initializer (vectors + tables)
  │     │    └── seed.js            # Mock data loader with local embedding generation
  │     ├── /src
  │     │    ├── /db
  │     │    │    ├── client.js     # pg Pool configuration
  │     │    │    └── queries.js    # Direct parameterized queries
  │     │    ├── /llm
  │     │    │    ├── client.js     # OpenRouter fallback client
  │     │    │    └── orchestrator.js # Agent loop + SSE stream writer
  │     │    ├── /tools
  │     │    │    ├── index.js      # Tool registry & schemas
  │     │    │    ├── getAccountStatus.js
  │     │    │    ├── getBillingHistory.js
  │     │    │    ├── checkNetworkStatus.js
  │     │    │    ├── raiseTicket.js
  │     │    │    └── searchKnowledgeBase.js
  │     │    ├── /routes
  │     │    │    ├── chat.js       # Chat stream router
  │     │    │    └── customers.js  # Selector endpoints
  │     │    └── server.js          # Express entrypoint & health check
  │     └── package.json
  │
  ├── .gitignore
  └── .env                    # System configurations (ignored by git)
```

---

## 🚀 Setup & Execution

### 1. Configure Environment Variables
A `.env` file has been created at the root of the project. Make sure you insert your OpenRouter API Key before using the chat agent:

```env
DATABASE_URL=postgresql://neondb_owner:npg_6pCoSGu9BEhv@ep-empty-breeze-aim6lbrq-pooler.c-4.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
OPENROUTER_API_KEY=<PASTE_YOUR_OPENROUTER_API_KEY_HERE>
PORT=4000
```

### 2. Verify Database Migration & Seeding
The database tables and vector extensions have already been successfully migrated and seeded with mock details:
- **10 Mock Customers** (with different statuses: `active`, `suspended`, `overdue`)
- **Active Network Incidents** mapped to specific pincodes
- **Billing Histories** showing paid, pending, and failed charges
- **13 Knowledge Base Articles** (embedded locally using `all-MiniLM-L6-v2` and saved in `kb_articles`)

*If you ever need to reset or re-seed the tables, you can run the following inside the `/server` folder:*
```bash
npm run seed
```

### 3. Running the Servers
Both backend and frontend servers are configured and currently running:

- **Express Server**: http://localhost:4000 (Health Check: `/api/health`)
- **Vite React Dev Server**: http://localhost:5173/

---

## 🎯 Demo Scenarios

Once the OpenRouter key is inserted in `.env`, open `http://localhost:5173/` and select a profile to test the agent using these built-in test starters:

1. **Double Charge Check (Dispute)**
   - **Click**: `💳 Billing Dispute` starter or type *"Why is there a pending bill? Can you check my double charge?"*
   - **Agent Actions**: Invokes `getBillingHistory` to verify charges, queries the `searchKnowledgeBase` about refunds, and invites/creates a support ticket via `raiseTicket` if needed.
   
2. **Outage Check**
   - **Click**: `🌐 Outage Report` starter or type *"My internet has been down for an hour. Is there an outage in my area?"*
   - **Agent Actions**: Checks `checkNetworkStatus` automatically using the customer's home pincode, searches `searchKnowledgeBase` for router diagnostics, and advises the customer.

3. **Plan Upgrade**
   - **Click**: `⚡ Plan Upgrade` starter or type *"I want to upgrade my plan to get faster speeds. What options do I have?"*
   - **Agent Actions**: Invokes `getAccountStatus` to read current plan, searches `searchKnowledgeBase` for plan pricing packages, and details the upgrade choices to the customer.
