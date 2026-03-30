/**
 * Hono webhook server — main entry point
 *
 * Routes:
 *   POST /webhook/recruitee   — Recruitee webhooks (candidate, job events)
 *   POST /agents/sourcing     — trigger sourcing for a vacancy
 *   POST /agents/insights     — trigger pipeline insights (also runs on schedule)
 *   POST /agents/setup        — run Recruitee setup/sync
 *   POST /agents/hm-update    — trigger HM updates for all vacancies
 *   GET  /health              — uptime check
 */

import { Hono } from "hono";
import { verifyWebhookSignature } from "./lib/recruitee.js";
import { handleWebhookEvent, type RecruiteeWebhookPayload } from "./agents/orchestrator.js";
import { runSourcing } from "./agents/sourcing.js";
import { runInsights } from "./agents/insights.js";
import { runSetup, type SetupMode } from "./agents/setup.js";
import { runAllHmUpdates } from "./agents/hm-update.js";

const app = new Hono();

// ─── Health ───────────────────────────────────────────────────────────────────

app.get("/health", (c) => c.json({ ok: true, ts: new Date().toISOString() }));

// ─── Recruitee webhook ────────────────────────────────────────────────────────

app.post("/webhook/recruitee", async (c) => {
  const rawBody = await c.req.text();
  const signature = c.req.header("X-Recruitee-Signature") ?? "";

  // Verify HMAC signature
  if (!verifyWebhookSignature(rawBody, signature)) {
    console.warn("[server] Invalid Recruitee webhook signature — rejected");
    return c.json({ error: "Unauthorized" }, 401);
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return c.json({ error: "Invalid JSON" }, 400);
  }

  // Recruitee webhook format:
  // { event_type, event_subtype, id, created_at, attempt_count, payload: { ... } }
  const eventType = (body["event_type"] as string) ?? (body["event"] as string);
  const payload = (body["payload"] as Record<string, unknown>) ?? body;

  if (!eventType) {
    return c.json({ error: "Missing event_type" }, 400);
  }

  const webhookPayload: RecruiteeWebhookPayload = {
    event: eventType,
    data: {
      ...payload,
      // Carry over event_subtype so orchestrator can use it
      event_subtype: body["event_subtype"] ?? null,
    },
    created_at: body["created_at"] as string | undefined,
    company_id: body["company_id"] as string | number | undefined,
  };

  // Respond immediately — process async so Recruitee doesn't time out (10s limit)
  c.executionCtx?.waitUntil(handleWebhookEvent(webhookPayload));

  // If no waitUntil (Railway Node), fire and forget
  if (!c.executionCtx) {
    handleWebhookEvent(webhookPayload).catch((err) =>
      console.error("[server] Webhook processing error:", err)
    );
  }

  return c.json({ received: true });
});

// ─── Agent routes (on-demand triggers) ───────────────────────────────────────

/** POST /agents/sourcing — body: { vacancyId, maxResults? } */
app.post("/agents/sourcing", async (c) => {
  const body = await c.req.json<{ vacancyId?: string; maxResults?: number }>();
  if (!body.vacancyId) return c.json({ error: "Missing vacancyId" }, 400);

  runSourcing(body.vacancyId, body.maxResults).catch(console.error);
  return c.json({ started: true, vacancyId: body.vacancyId });
});

/** POST /agents/insights — triggers pipeline analysis for all vacancies */
app.post("/agents/insights", async (c) => {
  runInsights().catch(console.error);
  return c.json({ started: true });
});

/** POST /agents/setup — body: { mode?: "full" | "sync" } */
app.post("/agents/setup", async (c) => {
  const body = await c.req.json<{ mode?: SetupMode }>().catch(() => ({ mode: "full" as SetupMode }));
  runSetup(body.mode ?? "full").catch(console.error);
  return c.json({ started: true, mode: body.mode ?? "full" });
});

/** POST /agents/hm-update — triggers HM update emails for all active vacancies */
app.post("/agents/hm-update", async (c) => {
  runAllHmUpdates().catch(console.error);
  return c.json({ started: true });
});

// ─── Named export for Vercel adapter ──────────────────────────────────────────
export { app };

// ─── Start (Node.js / tsx local dev) ─────────────────────────────────────────

const port = parseInt(process.env["PORT"] ?? "3000", 10);

// Node.js startup (tsx, Railway, etc.)
import { serve } from "@hono/node-server";
serve({ fetch: app.fetch, port }, () => {
  console.log(`[server] Hono server running on http://localhost:${port}`);
});

export default { port, fetch: app.fetch };

console.log(`[server] Hono server running on port ${port}`);
