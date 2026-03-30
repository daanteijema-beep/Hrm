import { NextResponse } from "next/server";
import { runAllHmUpdates } from "@/agents/hm-update";

export const maxDuration = 300;

export async function POST() {
  void runAllHmUpdates().catch(console.error);
  return NextResponse.json({ started: true });
}

// Also support GET so Vercel cron can call it directly
export async function GET() {
  void runAllHmUpdates().catch(console.error);
  return NextResponse.json({ started: true });
}
