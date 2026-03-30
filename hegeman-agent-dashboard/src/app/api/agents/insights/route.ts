import { NextResponse } from "next/server";
import { runInsights } from "@/agents/insights";

export const maxDuration = 300;

export async function POST() {
  void runInsights().catch(console.error);
  return NextResponse.json({ started: true });
}

// Also support GET so Vercel cron can call it directly
export async function GET() {
  void runInsights().catch(console.error);
  return NextResponse.json({ started: true });
}
