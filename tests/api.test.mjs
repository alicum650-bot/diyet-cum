import test from "node:test";
import assert from "node:assert/strict";
import { sharedLimit, guard } from "../api/estimate.js";

test("ortak limit: ayar yoksa devreye girmez", async () => {
  assert.equal(await sharedLimit("1.1.1.1", {}), null);
});
test("ortak limit: sayaç eşiği aşınca 429 döner", async () => {
  const env = { UPSTASH_REDIS_REST_URL: "https://x.upstash.io", UPSTASH_REDIS_REST_TOKEN: "t" };
  const f = n => async () => ({ ok: true, json: async () => [{ result: n }, { result: 1 }] });
  assert.equal(await sharedLimit("1.1.1.1", env, f(30)), null);
  assert.equal((await sharedLimit("1.1.1.1", env, f(31))).status, 429);
});
test("ortak limit: Redis erişilemezse istek engellenmez", async () => {
  const env = { UPSTASH_REDIS_REST_URL: "https://x.upstash.io", UPSTASH_REDIS_REST_TOKEN: "t" };
  assert.equal(await sharedLimit("1.1.1.1", env, async () => { throw new Error("ağ"); }), null);
  assert.equal(await sharedLimit("1.1.1.1", env, async () => ({ ok: false })), null);
});
test("guard: yabancı kaynak reddedilir", () => {
  assert.equal(guard({ headers: { host: "a.app", origin: "https://evil.com" }, socket: {} }).status, 403);
});
