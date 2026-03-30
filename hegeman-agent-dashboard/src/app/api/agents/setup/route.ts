import { NextRequest, NextResponse } from "next/server";
import { runSetup, type SetupMode } from "@/agents/setup";

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  let mode: SetupMode = "full";
  try {
    const body = await req.json() as { mode?: SetupMode };
    mode = body.mode ?? "full";
  } catch {
    // no body — default to full
  }
  void runSetup(mode).catch(console.error);
  return NextResponse.json({ started: true, mode });
}
