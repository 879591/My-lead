import { NextRequest } from "next/server";

export async function readJson(request: NextRequest): Promise<{ value: unknown } | { error: string }> {
  try {
    return { value: await request.json() };
  } catch {
    return { error: "request body must be valid JSON" };
  }
}
