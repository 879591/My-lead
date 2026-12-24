import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest, NextResponse } from "next/server";
import { authorizeCron, authorizeDashboard } from "../lib/auth";

test("dashboard key rejects missing and wrong credentials and accepts the configured key", () => {
  const previous = process.env.DASHBOARD_KEY;
  process.env.DASHBOARD_KEY = "local-test-dashboard-key";
  try {
    const missing = authorizeDashboard(new NextRequest("https://example.test/api/leads"));
    const wrong = authorizeDashboard(new NextRequest("https://example.test/api/leads", {
      headers: { "x-dashboard-key": "wrong" },
    }));
    const correct = authorizeDashboard(new NextRequest("https://example.test/api/leads", {
      headers: { "x-dashboard-key": "local-test-dashboard-key" },
    }));

    assert.ok(missing instanceof NextResponse);
    assert.equal(missing.status, 401);
    assert.ok(wrong instanceof NextResponse);
    assert.equal(wrong.status, 401);
    assert.equal(correct, null);
  } finally {
    if (previous === undefined) delete process.env.DASHBOARD_KEY;
    else process.env.DASHBOARD_KEY = previous;
  }
});

test("cron route requires its separate bearer secret", () => {
  const previous = process.env.CRON_SECRET;
  process.env.CRON_SECRET = "local-test-cron-secret";
  try {
    const missing = authorizeCron(new NextRequest("https://example.test/api/hunt/cron"));
    const wrong = authorizeCron(new NextRequest("https://example.test/api/hunt/cron", {
      headers: { authorization: "Bearer not-the-secret" },
    }));
    const correct = authorizeCron(new NextRequest("https://example.test/api/hunt/cron", {
      headers: { authorization: "Bearer local-test-cron-secret" },
    }));

    assert.ok(missing instanceof NextResponse);
    assert.equal(missing.status, 401);
    assert.ok(wrong instanceof NextResponse);
    assert.equal(wrong.status, 401);
    assert.equal(correct, null);
  } finally {
    if (previous === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = previous;
  }
});
