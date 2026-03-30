/**
 * Vercel Functions entry point — wraps the Hono app with the Vercel adapter.
 * All routes defined in src/server.ts are served here.
 *
 * Runs as a Node.js serverless function (not Edge) because agents use fs.readFile
 * to load skill prompts — a Node.js-only API.
 *
 * Deploy as a separate Vercel project (root directory = agent-hegeman root).
 * Set all env vars (RECRUITEE_*, ANTHROPIC_API_KEY, SUPABASE_*) in Vercel.
 */

import { handle } from 'hono/vercel'
import { app } from '../src/server.js'

// Force Node.js runtime — agents use fs.readFile which is not available on Edge
export const runtime = 'nodejs'

// 60s max on Vercel Hobby; long-running agent work is fire-and-forget via waitUntil
export const maxDuration = 60

export default handle(app)
