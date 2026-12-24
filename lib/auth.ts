import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

function matchesSecret(provided: string | null, expected: string | undefined) {
  if (!provided || !expected) return false;
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  return providedBuffer.length === expectedBuffer.length && timingSafeEqual(providedBuffer, expectedBuffer);
}

function authorize(request: NextRequest, header: string, secret: string | undefined, label: string) {
  if (!secret) return NextResponse.json({ error: `${label} is not configured` }, { status: 500 });
  if (!matchesSecret(request.headers.get(header), secret)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return null;
}

export function authorizeDashboard(request: NextRequest) {
  return authorize(request, "x-dashboard-key", process.env.DASHBOARD_KEY, "dashboard key");
}

export function authorizeCron(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? null;
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return NextResponse.json({ error: "cron secret is not configured" }, { status: 500 });
  if (!matchesSecret(token, cronSecret)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return null;
}
