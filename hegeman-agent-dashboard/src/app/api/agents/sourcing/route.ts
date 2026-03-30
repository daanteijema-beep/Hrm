import { NextRequest, NextResponse } from "next/server";
import { runSourcing } from "@/agents/sourcing";

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  const body = await req.json() as { vacancyId?: string; maxResults?: number };
  if (!body.vacancyId) {
    return NextResponse.json({ error: "Missing vacancyId" }, { status: 400 });
  }
  void runSourcing(body.vacancyId, body.maxResults).catch(console.error);
  return NextResponse.json({ started: true, vacancyId: body.vacancyId });
}
