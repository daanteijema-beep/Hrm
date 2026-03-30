import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/recruitee";
import { handleWebhookEvent, type RecruiteeWebhookPayload } from "@/agents/orchestrator";

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("X-Recruitee-Signature") ?? "";

  if (!verifyWebhookSignature(rawBody, signature)) {
    console.warn("[webhook] Invalid Recruitee signature — rejected");
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const eventType = (body["event_type"] as string) ?? (body["event"] as string);
  const payload = (body["payload"] as Record<string, unknown>) ?? body;

  if (!eventType) {
    return NextResponse.json({ error: "Missing event_type" }, { status: 400 });
  }

  const webhookPayload: RecruiteeWebhookPayload = {
    event: eventType,
    data: {
      ...payload,
      event_subtype: body["event_subtype"] ?? null,
    },
    created_at: body["created_at"] as string | undefined,
    company_id: body["company_id"] as string | number | undefined,
  };

  // Respond immediately, process async so Recruitee doesn't time out (10s limit)
  void handleWebhookEvent(webhookPayload).catch((err) =>
    console.error("[webhook] Processing error:", err)
  );

  return NextResponse.json({ received: true });
}
