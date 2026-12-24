import { NextRequest } from "next/server";
import { authorizeDashboard } from "@/lib/auth";
import { collectLeads } from "@/lib/hunt";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const denied = authorizeDashboard(request);
  if (denied) return denied;
  return collectLeads();
}
