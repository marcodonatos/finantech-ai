import assert from "node:assert/strict";
import { test } from "node:test";
import { configureTestEnvironment } from "./testEnvironment";
import { createTestFixtures } from "./testFixtures";
import { startTestServer } from "./testServer";
import { TERMS_VERSION } from "../src/config/terms";
import { AI_CONSENT_VERSION } from "../src/config/aiConsent";

const MOCK_REPLY = "Resposta simulada antes do provedor.";
const REQUEST_TIMEOUT_MS = 20_000;

function barrier() {
  let release!: () => void;
  const promise = new Promise<void>((resolve) => { release = resolve; });
  return { promise, release };
}

function synchronization() {
  return { entered: barrier(), gate: barrier(), aborted: barrier() };
}

test("Assistant - pre-provider consent integration", { timeout: 300_000 }, async (t) => {
  configureTestEnvironment();
  const { prisma } = await import("../src/lib/prisma.js");
  try {
    const fixtures = await createTestFixtures();
    const ids = fixtures.users.map(user => user.id);
    try {
      const [a, b, c, d] = fixtures.users;
      assert.ok(a && b && c && d);
      const validDate = new Date(Date.now() - 60_000);
      await prisma.user.updateMany({
        where: { id: { in: ids } },
        data: {
          termsAccepted: true, termsAcceptedAt: validDate,
          termsAcceptedVersion: TERMS_VERSION,
          aiConsent: true, aiConsentAt: validDate,
          aiConsentVersion: AI_CONSENT_VERSION,
        },
      });
      let sync: ReturnType<typeof synchronization> | undefined;
      const server = await startTestServer(
        { scenario: "success", delayMs: 0, reply: MOCK_REPLY },
        { beforeConsentRecheck: async (signal) => {
          const current = sync;
          if (!current) return;
          const onAbort = () => current.aborted.release();
          signal.addEventListener("abort", onAbort, { once: true });
          try {
            if (signal.aborted) onAbort();
            current.entered.release();
            await Promise.race([current.gate.promise, current.aborted.promise]);
            signal.throwIfAborted();
          } finally {
            signal.removeEventListener("abort", onAbort);
          }
        } },
      );
      try {
        async function request(endpoint: string, method: string, token: string, body?: unknown, signal?: AbortSignal) {
          const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
          const response = await fetch(`${server.baseUrl}${endpoint}`, {
            method,
            headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
            body: body === undefined ? undefined : JSON.stringify(body),
            redirect: "error",
            signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
          });
          assert.equal(response.headers.get("cache-control"), "no-store");
          const data = await response.json();
          assert.ok(data && typeof data === "object" && !Array.isArray(data));
          return { status: response.status, data };
        }
        const chat = (token: string, signal?: AbortSignal) => request("/api/assistant/chat", "POST", token, { message: "Qual e o meu saldo financeiro?", history: [] }, signal);
        const readConsent = (id: string) => prisma.user.findUniqueOrThrow({ where: { id }, select: { aiConsent: true, aiConsentAt: true, aiConsentVersion: true } });
        const originalB = await readConsent(b.id);
        type Result = Awaited<ReturnType<typeof chat>>;
        function blocked(result: Result, status: number, code?: string) {
          assert.equal(result.status, status);
          assert.equal(typeof result.data.message, "string");
          assert.equal("reply" in result.data, false);
          if (code) assert.equal(result.data.code, code);
          if (code === "AI_CONSENT_REQUIRED") assert.equal(result.data.currentVersion, AI_CONSENT_VERSION);
        }
        async function works(token: string) {
          const before = server.provider.getStats();
          const result = await chat(token);
          assert.equal(result.status, 200);
          assert.equal(result.data.reply, MOCK_REPLY);
          const after = server.provider.getStats();
          assert.equal(after.started, before.started + 1);
          assert.equal(after.completed, before.completed + 1);
          assert.equal(after.active, 0);
        }
        async function waitEntered(current: ReturnType<typeof synchronization>, pending: Promise<Result>) {
          await Promise.race([current.entered.promise, pending.then(() => { throw new Error("Request finished before synchronization."); })]);
        }
        await t.test("Valid consent reaches provider", async () => { await works(a.token); });
        await t.test("Revocation before provider blocks all provider calls", async () => {
          const current = synchronization(); sync = current;
          const before = server.provider.getStats();
          const pending = chat(a.token); void pending.catch(() => {});
          try {
            await waitEntered(current, pending);
            assert.deepEqual(server.provider.getStats(), before);
            const revoked = await request("/api/ai-consent", "DELETE", a.token);
            assert.equal(revoked.status, 200);
            assert.equal(revoked.data.consent.accepted, false);
            assert.deepEqual(await readConsent(a.id), { aiConsent: false, aiConsentAt: null, aiConsentVersion: null });
            assert.deepEqual(server.provider.getStats(), before);
            current.gate.release();
            blocked(await pending, 403, "AI_CONSENT_REQUIRED");
            assert.deepEqual(server.provider.getStats(), before);
          } finally { current.gate.release(); sync = undefined; await pending.catch(() => {}); }
        });
        await t.test("Subsequent revoked request remains blocked", async () => {
          const before = server.provider.getStats();
          blocked(await chat(a.token), 403, "AI_CONSENT_REQUIRED");
          assert.deepEqual(server.provider.getStats(), before);
        });
        await t.test("Other user remains authorized", async () => {
          assert.deepEqual(await readConsent(b.id), originalB);
          await works(b.token);
        });
        await t.test("Consent can be granted again", async () => {
          const result = await request("/api/ai-consent", "POST", a.token, { accepted: true, version: AI_CONSENT_VERSION });
          assert.equal(result.status, 200);
          assert.equal(result.data.consent.accepted, true);
          const saved = await readConsent(a.id);
          assert.equal(saved.aiConsent, true);
          assert.equal(saved.aiConsentVersion, AI_CONSENT_VERSION);
          assert.ok(saved.aiConsentAt && saved.aiConsentAt.getTime() > 0 && saved.aiConsentAt.getTime() <= Date.now());
        });
        await t.test("Assistant recovers after new consent", async () => { await works(a.token); });
        await t.test("Deleted user before provider receives 401", async () => {
          const current = synchronization(); sync = current;
          const before = server.provider.getStats();
          const pending = chat(d.token); void pending.catch(() => {});
          try {
            await waitEntered(current, pending);
            assert.deepEqual(server.provider.getStats(), before);
            const deleted = await prisma.user.deleteMany({ where: { id: d.id } });
            assert.equal(deleted.count, 1);
            assert.equal(await prisma.user.count({ where: { id: d.id } }), 0);
            current.gate.release();
            blocked(await pending, 401);
            assert.deepEqual(server.provider.getStats(), before);
          } finally { current.gate.release(); sync = undefined; await pending.catch(() => {}); }
        });
        await t.test("Deleted user token remains invalid", async () => {
          const before = server.provider.getStats();
          blocked(await chat(d.token), 401, "SESSION_INVALID");
          assert.deepEqual(server.provider.getStats(), before);
        });
        await t.test("Client cancellation interrupts synchronization", async () => {
          const current = synchronization(); sync = current;
          const controller = new AbortController();
          const before = server.provider.getStats();
          const pending = chat(c.token, controller.signal); void pending.catch(() => {});
          let timer: ReturnType<typeof setTimeout> | undefined;
          try {
            await waitEntered(current, pending);
            assert.deepEqual(server.provider.getStats(), before);
            controller.abort();
            await assert.rejects(pending, { name: "AbortError" });
            await Promise.race([current.aborted.promise, new Promise<never>((_, reject) => {
              timer = setTimeout(() => reject(new Error("Server did not observe cancellation.")), 5_000);
            })]);
            assert.deepEqual(server.provider.getStats(), before);
          } finally {
            if (timer !== undefined) clearTimeout(timer);
            controller.abort(); current.gate.release(); sync = undefined;
            await pending.catch(() => {});
          }
        });
        await t.test("Same user recovers after cancellation", async () => { await works(c.token); });
        assert.deepEqual(await readConsent(b.id), originalB);
        assert.deepEqual(server.provider.getStats(), { started: 4, completed: 4, failed: 0, aborted: 0, active: 0, peakActive: 1 });
      } finally { sync?.gate.release(); await server.close(); }
    } finally {
      await fixtures.cleanup();
      assert.equal(await prisma.user.count({ where: { id: { in: ids } } }), 0);
    }
  } finally { await prisma.$disconnect(); }
});
