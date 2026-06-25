# Forge — Architectural Decisions & Autonomous Build Log

This document outlines the core architectural decisions, design patterns, and engineering trade-offs made by the autonomous coding agent during the development of Project Forge.

---

## 1. Core Framework & Runtime

- **Next.js 15 (App Router)**: Bootstrap with Next.js 15 to ensure compatibility with modern React Server Components (RSC) and server actions.
- **React 19 Compatibility**: Implemented fully under React 19. All custom hooks, contexts, and UI elements conform to React 19 specifications.
- **Strict TypeScript & ESLint**: Compiles under strict type-checking (`noImplicitAny`, etc.). Treatment of unused variables and explicit `any` types is kept completely clean, preventing compilation-blocking warnings.

---

## 2. Mocking & DX (Developer Experience)

- **MSW (Mock Service Worker) Interception**: Set up Mock Service Worker (`src/mocks/`) to intercept external LLM calls (OpenAI, Anthropic) in dev and testing environments, returning simulated streams and token metrics. This enables testing the playground and evaluation worker pipelines without requiring live API keys.
- **Resend Mock Mode**: Built a seamless fallback mock dispatcher for email invitation dispatching. If `RESEND_API_KEY` is not present, it log-dispatches invite tokens in dry-run mode, preventing runtime breaks.

---

## 3. Evaluation Engine & Workers

- **Dual Queueing Pipeline**: Designed `src/lib/eval/orchestrator.ts` to coordinate evaluation suites:
  - **Redis/BullMQ Queue**: Handles heavy evaluation test runs on a background worker thread.
  - **In-Memory Fallback Queue**: Instantly fallback to an in-memory polling stack if the local Redis instance is offline, ensuring 100% test reliability on local development machines.
- **10 Core Judges**: Structured judges locally (`src/lib/judges/index.ts`) for high performance and zero external dependencies:
  - NLP algorithms (BLEU, ROUGE-L) and vector calculations (Cosine Semantic Similarity) are written in raw JS/TS using token counters.
  - Latency and Cost judges scale mathematically based on trace metrics.
  - `LLM_JUDGE` streams candidate results to Claude with custom rubrics and extracts structured JSON outputs.

---

## 4. Security & REST API Auth

- **Workspace API Tokens**: Handled programmatically via SHA-256 hashed matching (`WorkspaceToken` table). Raw tokens (prefixed with `forge_tk_`) are generated securely and presented once, then verified using hashed lookups.
- **HMAC-SHA256 Webhook Signers**: Webhooks include cryptographic signatures in `x-forge-signature` calculated via HMAC-SHA256 headers using workspace secrets, verifying payload integrity for receivers.
- **Protected `/api/v1/*` Guard**: Built a Node-compatible token validation middleware (`src/lib/api/auth.ts`) which extracts Bearer tokens and checks expiration and revocation states in the DB.

---

## 5. Visual Asset Performance & WebGL

- **R3F SSR Workaround**: Wrapped all React Three Fiber (R3F) canvas elements inside hydrated, client-only mounting states (`useState`/`useEffect`). This prevents SSR compilation crashes during page pre-rendering.
- **Zero-Allocation Particle Waves**: Optimized the `useFrame` animation loop of `NeuralNetScene` and `MetricsPulse` to prevent garbage collection frame-drops:
  - Line geometries pre-allocate coordinate arrays on mount.
  - Coordinates are updated in-place on the pre-allocated buffers on each frame, avoiding memory allocations.
  - Explicit material and geometry `dispose()` calls are triggered on unmount to prevent GPU memory leaks.
- **Reduced Motion Accessibility**: Framer Motion route transitions and GSAP stagger animations read user system profiles (`prefers-reduced-motion`) and instantly disable animations or set final states to prevent motion sickness.
