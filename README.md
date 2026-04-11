# Claude Chatbot

A streaming chatbot UI built with **React + Vite + TypeScript**, backed by a **Vercel Function** that proxies requests to the Anthropic API. The API key never leaves the server.

---

## Features

- **Streaming responses** — tokens render in real time as Claude generates them
- **Loading states** — animated typing indicator while waiting for the first token; send button becomes a stop button mid-stream
- **Error handling** — network and API errors surface in a dismissible banner; partial responses are preserved if the user stops early
- **Backend proxy** — `ANTHROPIC_API_KEY` lives only in the Edge Function environment, never in client code
- **Light + dark mode** — follows system preference automatically

---

## Project structure

```
chatbot/
├── api/
│   └── chat.ts                # Vercel Function — Anthropic API proxy
├── src/
│   ├── types.ts               # Shared TypeScript types (Message, Role)
│   ├── hooks/
│   │   └── useChat.ts         # Streaming state management hook
│   ├── components/
│   │   ├── MessageList.tsx    # Scrolling message list + typing dots
│   │   └── ChatInput.tsx      # Auto-resize textarea, send / stop button
│   ├── App.tsx                # Root shell: header, error banner, layout
│   ├── App.css                # Chat UI styles
│   ├── index.css              # Global CSS variables + reset
│   └── main.tsx               # React entry point
├── .env.example               # Required environment variables (template)
├── .env.local                 # Local secrets — git-ignored
├── tests/                     # Unit and browser e2e tests
└── vercel.json                # Vercel project config
```

---

## Getting started

### 1. Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [Vercel CLI](https://vercel.com/docs/cli) — needed to run the Edge Function locally
  ```bash
  npm i -g vercel@latest
  ```
- An [Anthropic API key](https://console.anthropic.com/)

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Fill in your API key in `.env.local`:

```bash
ANTHROPIC_API_KEY=sk-ant-...
```

> `.env.local` is git-ignored (`*.local` rule in `.gitignore`) — it will never be committed.

### 4. Run locally

Use Vercel Dev so the Edge Function in `api/` is served alongside the Vite dev server:

```bash
npm run dev:vercel
```

Open [http://localhost:3000](http://localhost:3000).

> **Why not `npm run dev`?**  
> Plain `vite` doesn't run the `api/` functions. `npm run dev:vercel` starts Vercel Dev, which runs Vite internally _and_ mounts the Edge Functions on `/api/*`, matching the production environment exactly.

---

## Testing

Run the unit tests:

```bash
npm run test
```

Run the browser e2e test:

```bash
npm run test:e2e
```

The e2e test starts Vercel Dev and mocks `/api/chat`, so it verifies the chat flow without calling Anthropic.

---

## Deployment

Live app: [https://chatbot-delta-smoky-90.vercel.app/](https://chatbot-delta-smoky-90.vercel.app/)

### First-time setup

```bash
# Link this directory to a Vercel project
vercel link

# Add the secret to Vercel (or use the Dashboard)
vercel env add ANTHROPIC_API_KEY
# → paste your key, select the environments (Production / Preview / Development)
```

### Deploy

```bash
# Preview deployment
vercel

# Production deployment
vercel --prod
```

Vercel auto-detects the Vite framework, builds the frontend, and deploys `api/chat.ts` as an Edge Function.

---

## How streaming works

```
Browser                     Vercel Edge Function          Anthropic API
  │                                │                            │
  │──── POST /api/chat ───────────▶│                            │
  │      { messages: [...] }       │──── messages.create() ────▶│
  │                                │        stream: true        │
  │                                │◀─── content_block_delta ───│
  │◀─── text/plain stream ─────────│    (token by token)        │
  │  (chunks arrive in real time)  │                            │
```

1. The frontend sends the full conversation history to `/api/chat`.
2. The Edge Function opens a streaming request to Anthropic using `@anthropic-ai/sdk`.
3. Each `text_delta` event is forwarded to the browser via a `ReadableStream`.
4. `useChat` reads chunks with `response.body.getReader()` and appends them to the assistant message in React state — triggering a re-render per chunk.

---

## Changing the model

Open `api/chat.ts` and update the `MODEL` constant at the top:

```ts
const MODEL = 'claude-opus-4-5'; // ← change this
```

See the [Anthropic models overview](https://docs.anthropic.com/en/docs/about-claude/models) for available model IDs.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend framework | [React 19](https://react.dev/) |
| Build tool | [Vite](https://vite.dev/) |
| Language | TypeScript |
| Hosting + functions | [Vercel](https://vercel.com/) |
| AI provider | [Anthropic](https://www.anthropic.com/) (`@anthropic-ai/sdk`) |
