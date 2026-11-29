// Run: npx tsx apiError.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyApiError, statusOf } from "./app/utils/apiError.ts";

const http = (statusCode: number, statusMessage = "") => ({ statusCode, data: { statusMessage } });

test("401 -> session", () => assert.equal(classifyApiError(http(401, "Not authenticated")).kind, "session"));
test("403 -> forbidden", () => assert.equal(classifyApiError(http(403)).kind, "forbidden"));
test("404 -> notFound", () => assert.equal(classifyApiError(http(404)).kind, "notFound"));
test("409 -> conflict", () => assert.equal(classifyApiError(http(409)).kind, "conflict"));
test("413 -> tooLarge", () => assert.equal(classifyApiError(http(413)).kind, "tooLarge"));
test("429 -> rateLimit", () => assert.equal(classifyApiError(http(429)).kind, "rateLimit"));
test("400 and 422 -> invalid", () => {
  assert.equal(classifyApiError(http(400)).kind, "invalid");
  assert.equal(classifyApiError(http(422)).kind, "invalid");
});
test("500 and 503 -> server", () => {
  assert.equal(classifyApiError(http(500)).kind, "server");
  assert.equal(classifyApiError(http(503)).kind, "server");
});
test("no response (network FetchError) -> offline", () => {
  const e = Object.assign(new Error("fetch failed"), { name: "FetchError", request: "/api/x" });
  assert.equal(classifyApiError(e).kind, "offline");
  assert.equal(classifyApiError(new TypeError("Failed to fetch")).kind, "offline");
});
test("plain Error from our own code -> unknown (not 'offline')", () => {
  assert.equal(classifyApiError(new Error("boom")).kind, "unknown");
  assert.equal(classifyApiError(null).kind, "unknown");
});
test("status read from statusCode, status or response.status", () => {
  assert.equal(statusOf({ statusCode: 401 }), 401);
  assert.equal(statusOf({ status: 409 }), 409);
  assert.equal(statusOf({ response: { status: 500 } }), 500);
  assert.equal(statusOf({}), null);
});
test("server's own reason is carried along", () => {
  assert.equal(classifyApiError(http(400, "Enter a valid amount")).reason, "Enter a valid amount");
});
