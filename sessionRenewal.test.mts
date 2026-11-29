// Run: npx tsx sessionRenewal.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { renewedExpiry, REMEMBER_TTL_MS, SESSION_MAX_AGE_MS } from "./server/utils/sessionRenewal.ts";

const DAY = 24 * 60 * 60 * 1000;
const at = (ms: number) => new Date(ms);
const T0 = Date.parse("2026-01-01T12:00:00Z");

test("remembered session, used 5 days after login: extended to now + 30 days", () => {
  const s = { createdAt: at(T0), expiresAt: at(T0 + REMEMBER_TTL_MS) };
  const now = at(T0 + 5 * DAY);
  assert.equal(renewedExpiry(s, now)?.getTime(), now.getTime() + REMEMBER_TTL_MS);
});

test("used again within the same day: left alone (no write per request)", () => {
  const now = at(T0 + 5 * DAY);
  const s = { createdAt: at(T0), expiresAt: new Date(now.getTime() + REMEMBER_TTL_MS - 60 * 1000) };
  assert.equal(renewedExpiry(s, now), null);
});

test("renews again once a day has passed", () => {
  const first = T0 + 5 * DAY;
  const s = { createdAt: at(T0), expiresAt: at(first + REMEMBER_TTL_MS) };
  const now = at(first + DAY + 1000);
  assert.equal(renewedExpiry(s, now)?.getTime(), now.getTime() + REMEMBER_TTL_MS);
});

test("never extended beyond 180 days after login", () => {
  const created = T0;
  const now = at(created + 155 * DAY);
  const s = { createdAt: at(created), expiresAt: at(created + 160 * DAY) };
  assert.equal(renewedExpiry(s, now)?.getTime(), created + SESSION_MAX_AGE_MS);
});

test("at the cap there is nothing left to extend", () => {
  const s = { createdAt: at(T0), expiresAt: at(T0 + SESSION_MAX_AGE_MS) };
  assert.equal(renewedExpiry(s, at(T0 + 175 * DAY)), null);
});

test("short 'don't remember me' session (12 h) is never extended", () => {
  const s = { createdAt: at(T0), expiresAt: at(T0 + 12 * 60 * 60 * 1000) };
  assert.equal(renewedExpiry(s, at(T0 + 60 * 60 * 1000)), null);
});

test("expired session is never revived", () => {
  const s = { createdAt: at(T0), expiresAt: at(T0 + REMEMBER_TTL_MS) };
  assert.equal(renewedExpiry(s, at(T0 + REMEMBER_TTL_MS + 1000)), null);
  assert.equal(renewedExpiry(s, at(T0 + REMEMBER_TTL_MS)), null);
});
