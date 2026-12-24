import { NextRequest } from "next/server";
import { authorizeCron } from "@/lib/auth";
import { collectLeads } from "@/lib/hunt";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const denied = authorizeCron(request);
  if (denied) return denied;
  return collectLeads();
}
