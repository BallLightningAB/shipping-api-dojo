import { createHmac } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import {
	afterAll,
	afterEach,
	beforeAll,
	beforeEach,
	expect,
	it,
	vi,
} from "vitest";
import { schema } from "@/lib/db/schema";
import { getAccountPrivacyExport } from "./account-rights.sync";
import "@/routes/api/webhooks/creem";
import "@/routes/api/webhooks/resend";

// Never import the production client or accept a connection string here.
const pg = new PGlite();
const db = drizzle(pg);
const secret = Buffer.from("synthetic webhook fixture only").toString("base64");
const recipient = "target@example.invalid";

type Handler = (arg: { request: Request }) => Promise<Response>;
const state = vi.hoisted(() => ({
	posts: new Map<string, Handler>(),
	responseHeader: vi.fn(),
	capture: vi.fn(),
	email: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
	createFileRoute:
		(path: string) =>
		(options: { server: { handlers: { POST: Handler } } }) => {
			state.posts.set(path, options.server.handlers.POST);
			return options;
		},
}));
vi.mock("@tanstack/react-start", () => ({
	createServerFn: () => ({
		handler: (handler: () => Promise<unknown>) => handler,
	}),
}));
vi.mock("@tanstack/react-start/server", () => ({
	setResponseHeader: state.responseHeader,
}));
vi.mock("@/lib/auth/server", () => ({
	requireRequestSession: async () => ({ user: { id: "target" } }),
}));
vi.mock("@/lib/db/client", () => ({ getDb: () => db }));
vi.mock("@/lib/observability/logger", () => ({
	captureException: state.capture,
}));
vi.mock("@/lib/email/lifecycle", () => ({
	sendSubscriptionConfirmationEmail: state.email,
	sendPaymentFailureEmail: state.email,
	sendSubscriptionCancellationEmail: state.email,
}));

function post(provider: string, body: string, headers: Record<string, string>) {
	const path = `/api/webhooks/${provider}`;
	const handler = state.posts.get(path);
	if (!handler) {
		throw new Error("Missing test handler");
	}
	return handler({
		request: new Request(new URL(path, "https://test.invalid"), {
			body,
			method: "POST",
			headers,
		}),
	});
}

function emailRequest(id: string, to: string[], suffix = "") {
	const body = JSON.stringify({
		type: "email.bounced",
		data: {
			to,
			subject: "private subject",
			tags: { userId: "target" },
			bounce: { message: "private body" },
		},
	});
	const timestamp = Math.floor(Date.now() / 1000).toString();
	const signature = createHmac("sha256", Buffer.from(secret, "base64"))
		.update(`${id}.${timestamp}.${body}`)
		.digest("base64");
	return post("resend", body + suffix, {
		"svix-id": id,
		"svix-timestamp": timestamp,
		"svix-signature": `v1,${signature}`,
	});
}

function billingRequest(id: string, status: string) {
	const body = JSON.stringify({
		id,
		type: "subscription.updated",
		data: {
			metadata: { userId: "target" },
			customer: { email: recipient },
			subscription: { id: "sub-1", product_id: "monthly", status },
		},
	});
	return post("creem", body, {
		"x-creem-signature": createHmac("sha256", secret)
			.update(body)
			.digest("hex"),
	});
}

beforeAll(async () => {
	await migrate(db, { migrationsFolder: "drizzle" });
	await db.insert(schema.user).values([
		{ id: "target", name: "Test", email: recipient },
		{ id: "control", name: "Control", email: "control@example.invalid" },
	]);
}, 30_000);
beforeEach(async () => {
	vi.stubEnv("APP_BASE_URL", "https://test.invalid");
	vi.stubEnv("BETTER_AUTH_URL", "https://test.invalid");
	vi.stubEnv("BETTER_AUTH_SECRET", secret);
	vi.stubEnv("RESEND_FROM_EMAIL", "test@example.invalid");
	vi.stubEnv("RESEND_API_KEY", "re_fixture");
	vi.stubEnv("RESEND_WEBHOOK_SECRET", `whsec_${secret}`);
	vi.stubEnv("CREEM_WEBHOOK_SECRET", secret);
	vi.stubEnv("CREEM_PRO_ANNUAL_PRODUCT_ID", "annual");
	vi.stubEnv("CREEM_PRO_MONTHLY_PRODUCT_ID", "monthly");
	vi.stubEnv("CREEM_API_KEY", "fixture");
	await pg.exec("BEGIN");
});
afterEach(async () => {
	await pg.exec("ROLLBACK");
	vi.unstubAllEnvs();
	vi.clearAllMocks();
});
afterAll(async () => {
	await pg.close();
});

it("refuses unsigned, modified or unconfigured delivery events without writing", async () => {
	expect((await post("resend", "{}", {})).status).toBe(401);
	expect((await emailRequest("msg-1", [recipient], " ")).status).toBe(401);
	vi.stubEnv("RESEND_WEBHOOK_SECRET", undefined);
	expect((await emailRequest("msg-1", [recipient])).status).toBe(503);
	expect(await db.select().from(schema.emailEvents)).toEqual([]);
	expect(state.capture).not.toHaveBeenCalled();
});
it("keeps a single verified delivery reference on retry and checks ownership before export", async () => {
	for (const address of [recipient, "different@example.invalid"]) {
		expect((await emailRequest("msg-1", [address])).status).toBe(200);
	}
	await emailRequest("msg-2", ["other@example.invalid"]);
	await emailRequest("msg-3", [recipient, "other@example.invalid"]);
	const rows = await db
		.select()
		.from(schema.emailEvents)
		.orderBy(schema.emailEvents.id);
	expect(rows).toHaveLength(3);
	expect(rows[0]).toMatchObject({
		providerEventId: "msg-1",
		recipient,
		userId: "target",
		payload: {},
	});
	expect(rows[1]).toMatchObject({ userId: null, payload: {} });
	expect(rows[2]).toMatchObject({ userId: null, recipient: "", payload: {} });
	expect(JSON.stringify(rows)).not.toContain("private");
});
it("applies subscription changes and retries without copying billing payloads", async () => {
	expect((await post("creem", "{}", {})).status).toBe(401);
	for (const [id, status] of [
		["evt-1", "active"],
		["evt-2", "canceled"],
		["evt-2", "canceled"],
	]) {
		expect((await billingRequest(id, status)).status).toBe(200);
	}
	const rows = await db.select().from(schema.billingEvents);
	expect(rows).toHaveLength(2);
	for (const row of rows) {
		expect(row).toMatchObject({ payload: {}, subscriptionId: "sub-1" });
		expect(row.processedAt).toBeInstanceOf(Date);
	}
	const [sub] = await db.select().from(schema.subscriptions);
	expect(sub).toMatchObject({
		id: "sub-1",
		status: "canceled",
		planKey: "pro_monthly",
		rawPayload: {},
	});
	expect(state.email).toHaveBeenCalledTimes(1);
	expect(state.capture).not.toHaveBeenCalled();
});
it("reports failures without sending raw callback content to diagnostics", async () => {
	const marker = "private-message-content";
	const response = await post("creem", marker, {
		"x-creem-signature": createHmac("sha256", secret)
			.update(marker)
			.digest("hex"),
	});
	expect(response.status).toBe(500);
	expect(state.capture).toHaveBeenCalledWith(
		new Error("Creem webhook processing failed"),
		expect.objectContaining({ operation: "creem_webhook" })
	);
	expect(await response.text()).not.toContain(marker);
});

// Synthetic drill only. No account management endpoint executes this procedure.
async function seedDrill() {
	await pg.exec(`
INSERT INTO account (id,account_id,provider_id,user_id) SELECT id,id,'credential',id FROM "user";
INSERT INTO session (id,token,user_id,expires_at) SELECT id,'session-'||id,id,now() FROM "user";
INSERT INTO verification (id,identifier,value,expires_at) SELECT id,'reset-'||id,id,now() FROM "user";
INSERT INTO verification (id,identifier,value,expires_at) SELECT 'magic-'||id,'magic-'||id,json_build_object('email',email)::text,now() FROM "user";
INSERT INTO practice_seeds (id,user_id,surface,scope,seed) SELECT id,id,'lesson','demo',1 FROM "user";
INSERT INTO user_progress (user_id,progress_json) SELECT id,'{}' FROM "user";
INSERT INTO user_entitlements (user_id) SELECT id FROM "user";
INSERT INTO progress_merge_events (user_id,merge_strategy,local_snapshot,result_snapshot) SELECT id,'merge','{}','{}' FROM "user";
INSERT INTO certificates (id,user_id,certificate_type,credential_id) SELECT id,id,'demo',id FROM "user";
INSERT INTO subscriptions (id,user_id,status,plan_key,product_id,raw_payload) SELECT 'sub-'||id,id,'canceled','pro_monthly','monthly','{}' FROM "user";
INSERT INTO billing_events (id,event_type,subscription_id,payload) SELECT 'evt-'||id,'subscription.updated','sub-'||id,'{}' FROM "user";
INSERT INTO email_events (event_type,recipient,payload) SELECT 'email.delivered',email,'{}' FROM "user";
INSERT INTO billing_events (id,event_type,subscription_id,payload) VALUES ('hold-1','invoice.paid','sub-target','{}');
`);
}
async function snapshot() {
	const rows = await pg.query<{ tablename: string }>(
		"SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename"
	);
	const records: Record<string, string[]> = {};
	for (const { tablename } of rows.rows) {
		const result = await pg.query<{ data: string }>(
			`SELECT to_jsonb(fixture)::text AS data FROM "${tablename}" fixture ORDER BY data`
		);
		records[tablename] = result.rows.map((row) => row.data);
	}
	return records;
}
it("rehearses manual erasure, financial hold, repeat request and rollback with two synthetic identities", async () => {
	await seedDrill();
	const baseline = await snapshot();
	expect(Object.keys(baseline)).toHaveLength(Object.keys(schema).length);
	const expected: Record<string, string[]> = {};
	for (const [name, rows] of Object.entries(baseline)) {
		const control = rows.filter(
			(row) => row.includes("control") || row.includes("hold-1")
		);
		expect(control.some((row) => row.includes("control"))).toBe(true);
		expect(rows.length - control.length).toBe(name === "verification" ? 2 : 1);
		expected[name] = control;
	}
	expect(expected.billing_events).toHaveLength(2);
	await pg.exec("SAVEPOINT rehearsal");
	for (const _attempt of [1, 2]) {
		// Exact fixture identifiers only. Production requires individual ownership and hold review.
		await pg.exec(`
 DELETE FROM verification WHERE id IN ('target','magic-target');
 DELETE FROM billing_events WHERE id <> 'hold-1' AND subscription_id IN (SELECT id FROM subscriptions WHERE user_id='target');
 DELETE FROM subscriptions WHERE user_id='target';
 DELETE FROM email_events WHERE recipient='target@example.invalid';
 DELETE FROM user_entitlements WHERE user_id='target';
 DELETE FROM user_progress WHERE user_id='target';
 DELETE FROM progress_merge_events WHERE user_id='target';
 DELETE FROM certificates WHERE user_id='target';
 DELETE FROM "user" WHERE id='target';
 `);
		expect(await snapshot()).toEqual(expected);
	}
	await pg.exec("ROLLBACK TO SAVEPOINT rehearsal");
	expect(await snapshot()).toEqual(baseline);
});

it("returns only aggregate retention counts and leaves every fixture unchanged", async () => {
	await seedDrill();
	await pg.exec(`
		UPDATE session SET expires_at = now() + interval '1 day' WHERE id = 'control';
		UPDATE progress_merge_events SET created_at = now() - interval '31 days' WHERE user_id = 'target';
		UPDATE subscriptions SET raw_payload = '{"test":"private"}' WHERE user_id = 'target';
	`);
	const baseline = await snapshot();
	const sql = await readFile("scripts/privacy-inventory.sql", "utf8");
	const result = await pg.query<{
		category: string;
		total: number;
		review: number | null;
	}>(sql);
	expect(result.fields.map((field) => field.name)).toEqual([
		"category",
		"total",
		"review",
	]);
	expect(result.rows.map((row) => row.category)).toEqual(Object.keys(baseline));
	for (const row of result.rows) {
		expect(Number(row.total)).toBe(baseline[row.category].length);
	}
	const counts = Object.fromEntries(
		result.rows.map((row) => [
			row.category,
			row.review === null ? null : Number(row.review),
		])
	);
	expect(counts).toEqual({
		user: null,
		user_progress: 0,
		user_entitlements: 0,
		practice_seeds: null,
		certificates: 0,
		account: 0,
		session: 1,
		verification: 4,
		progress_merge_events: 1,
		subscriptions: 1,
		email_events: 2,
		billing_events: 3,
	});
	expect(await snapshot()).toEqual(baseline);
});

it("exports only the signed-in user's saved practice counts and dates", async () => {
	const initial = await getAccountPrivacyExport();
	expect(initial.practiceSummary).toEqual([]);
	await pg.exec(`
 INSERT INTO practice_seeds (id,user_id,surface,scope,seed,updated_at) VALUES
 ('s1','target','lesson','private-lesson',9990001,'2026-03-01T10:00:00Z'),
 ('s2','target','lesson','private-lesson-2',9990002,'2026-03-02T10:00:00Z'),
 ('s3','control','lesson','foreign-lesson',9990003,'2026-03-03T10:00:00Z'),
 ('s4','control','arena-cards','foreign-cards',9990004,'2026-03-04T10:00:00Z'),
 ('s5','target','unexpected-private','private-scope',9990005,'2026-03-05T10:00:00Z'),
 ('s6','target','arena-scenario','private-scenario',9990006,'2026-03-06T10:00:00Z');
 INSERT INTO certificates (id,user_id,certificate_type,credential_id,credential_url,metadata)
 VALUES ('cert','target','demo','private-id','https://example.invalid/private','{"detail":"private-detail"}');
 `);
	const result = await getAccountPrivacyExport();
	expect(state.responseHeader).toHaveBeenCalledWith(
		"Cache-Control",
		"private, no-store"
	);
	expect(result.practiceSummary).toStrictEqual([
		{
			surface: "arena-scenario",
			savedConfigurations: 1,
			lastUpdated: new Date("2026-03-06T10:00:00Z"),
		},
		{
			surface: "lesson",
			savedConfigurations: 2,
			lastUpdated: new Date("2026-03-02T10:00:00Z"),
		},
	]);
	const serialized = JSON.stringify(result);
	for (const marker of [
		"private-",
		"foreign-",
		"999000",
		"unexpected-private",
		"example.invalid/private",
		"control@example.invalid",
		"credentialId",
		"credentialUrl",
	]) {
		expect(serialized).not.toContain(marker);
	}
});

it("distinguishes a missing practice table from an account with no saved configurations", async () => {
	await pg.exec(
		"ALTER TABLE practice_seeds RENAME TO practice_seeds_legacy_fixture"
	);
	const result = await getAccountPrivacyExport();
	expect(result.account.email).toBe(recipient);
	expect(result.practiceSummary).toBeNull();
	expect(result.serviceNotes).toContain(
		"Practice summaries are unavailable. Contact support for a manual review."
	);
});

it("does not hide other practice query errors", async () => {
	await pg.exec(
		"ALTER TABLE practice_seeds RENAME COLUMN surface TO obsolete_surface"
	);
	await expect(getAccountPrivacyExport()).rejects.toThrow();
});

it("flags missing owners without exposing identities or double counting retention flags", async () => {
	await seedDrill();
	await pg.exec(`
 UPDATE user_progress SET user_id='missing-owner' WHERE user_id='target';
 UPDATE user_entitlements SET user_id='missing-owner' WHERE user_id='target';
 UPDATE certificates SET user_id='missing-owner' WHERE user_id='target';
 UPDATE subscriptions SET user_id='missing-owner' WHERE user_id='target';
 UPDATE progress_merge_events SET user_id='missing-owner' WHERE user_id='target';
 UPDATE billing_events SET user_id='control' WHERE id='evt-control';
 UPDATE billing_events SET user_id='missing-owner' WHERE id='evt-target';
 UPDATE billing_events SET payload='{"detail":"sensitive"}' WHERE id='hold-1';
 UPDATE email_events SET user_id='control' WHERE recipient='control@example.invalid';
 UPDATE email_events SET user_id='missing-owner' WHERE recipient='target@example.invalid';
 INSERT INTO email_events (event_type,recipient,payload,occurred_at)
 VALUES ('email.delivered','other@example.invalid','{"detail":"sensitive"}',now()-interval '31 days');
 `);
	const baseline = await snapshot();
	const sql = await readFile("scripts/privacy-inventory.sql", "utf8");
	const result = await pg.query<{
		category: string;
		total: number;
		review: number | null;
	}>(sql);
	const counts = Object.fromEntries(
		result.rows.map((row) => [row.category, Number(row.review)])
	);
	expect(counts).toMatchObject({
		user_progress: 1,
		user_entitlements: 1,
		certificates: 1,
		subscriptions: 1,
		progress_merge_events: 1,
		billing_events: 2,
		email_events: 2,
	});
	for (const row of result.rows) {
		expect(Number(row.total)).toBe(baseline[row.category].length);
	}
	const serialized = JSON.stringify(result.rows);
	for (const marker of [
		"missing-owner",
		"example.invalid",
		"sensitive",
		"evt-target",
	]) {
		expect(serialized).not.toContain(marker);
	}
	expect(await snapshot()).toEqual(baseline);
});
