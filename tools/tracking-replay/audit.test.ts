import assert from "node:assert/strict";
import { test } from "node:test";
import { audit, parseInput } from "./audit.ts";

const early = "2026-10-25T00:30:00Z";
const now = "2026-10-25T01:30:00Z";
const after = "2026-10-25T02:30:00Z";
const scan = {
	ref: "e_1",
	occurredAt: early,
	receivedAt: after,
	status: "in_transit",
};
const base = {
	schemaVersion: "1",
	batchRef: "b_x",
	shipmentRef: "s_9",
	leg: "outbound",
	snapshot: { status: "delivered", asOf: now },
	events: [scan],
};
const result = (...scans: Partial<typeof scan>[]) =>
	audit({ ...base, events: scans.map((s) => ({ ...scan, ...s })) });
const malformed: Record<string, unknown> = {
	absent: null,
	number: 8,
	array: [],
	empty: {},
	untrusted: { ...base, url: "example.com" },
	version: { ...base, schemaVersion: 1 },
	leg: { ...base, leg: "mixed" },
	ref: { ...base, batchRef: "s_1" },
	tracking: { ...base, shipmentRef: "123456789" },
	email: { ...base, shipmentRef: "s_a@b" },
	nested: { ...base, snapshot: { ...base.snapshot, notes: "x" } },
	invalid: { ...base, snapshot: null },
	missing: { ...base, snapshot: {} },
	none: { ...base, events: [] },
	over: { ...base, events: new Array(101).fill(scan) },
	raw: { ...base, events: [{ ...scan, headers: {} }] },
	hole: { ...base, events: [null] },
	status: { ...base, events: [{ ...scan, status: "lost" }] },
	id: { ...base, events: [{ ...scan, ref: "e_" }] },
	long: { ...base, events: [{ ...scan, ref: `e_${"a".repeat(25)}` }] },
};
for (const [name, input] of Object.entries(malformed)) {
	test(`reject ${name}`, () => assert.throws(() => audit(input)));
}
for (const value of [
	"2025-02-29T11:00:00Z",
	"2026-09-31T02:00:00Z",
	"2026-03-01",
	"2026-02-01T11:00:00",
	"2026-02-01T24:00:00Z",
	"2026-02-01T11:00:00-00:00",
	"2026-10-25T02:00:61Z",
	"2026-10-25T02:00:00+28:00",
]) {
	test(`reject timestamp ${value}`, () =>
		assert.throws(() => result({ occurredAt: value })));
}
test("earlier scan arriving late preserves the trusted summary", () =>
	assert.deepEqual(result({}, {}), {
		schemaVersion: "1",
		ruleVersion: "1.0.0",
		batchRef: "b_x",
		shipmentRef: "s_9",
		decision: "preserve",
		reasons: ["duplicate_event", "late_scan"],
		evidenceRefs: ["e_1"],
		receivedCount: 2,
		distinctEventCount: 1,
		scope: "provided_batch",
	}));
test("earlier received history needs no late scan warning", () =>
	assert.deepEqual(result({ receivedAt: early }).reasons, []));
test("same ID at distinct times requires review", () =>
	assert.equal(result({}, { occurredAt: after }).decision, "review"));
test("changed status under same ID requires review", () =>
	assert.equal(result({}, { status: "exception" }).decision, "review"));
test("equivalent local time across DST change compares absolute instants", () =>
	assert.equal(
		result(
			{ occurredAt: "2026-10-25T02:30:00+02:00" },
			{ occurredAt: "2026-10-25T02:30:00+01:00" }
		).decision,
		"review"
	));
test("same instant in two timezones deduplicates", () =>
	assert(
		result(
			{},
			{ occurredAt: "2026-10-25T02:30:00+02:00", receivedAt: now }
		).reasons.includes("duplicate_event")
	));
test("new status after the snapshot asks for refresh", () =>
	assert.equal(result({ occurredAt: after }).decision, "refresh"));
test("same status after the snapshot leaves it intact", () =>
	assert.equal(
		result({ occurredAt: after, status: "delivered" }).decision,
		"preserve"
	));
test("simultaneous snapshot disagreement", () =>
	assert.equal(result({ occurredAt: now }).decision, "review"));
test("clock inversion", () =>
	assert.equal(
		result({ occurredAt: after, receivedAt: now }).decision,
		"review"
	));
test("unique identifiers retained", () =>
	assert.equal(result({}, { ref: "e_2" }).distinctEventCount, 2));
test("unknown scan needs review", () =>
	assert.equal(result({ status: "unknown" }).decision, "review"));
test("unknown snapshot needs review", () =>
	assert.equal(
		audit({ ...base, snapshot: { status: "unknown", asOf: now } }).decision,
		"review"
	));
test("return leg accepted", () =>
	assert.equal(audit({ ...base, leg: "return" }).decision, "preserve"));
test("upper bound", () =>
	assert.equal(
		audit({ ...base, events: new Array(100).fill(scan) }).receivedCount,
		100
	));
test("replay orders always produce identical evidence, review overrides refresh", () => {
	const rows = [
		scan,
		{ ...scan, ref: "e_4", status: "exception" },
		{ ...scan, ref: "e_2", occurredAt: after },
		scan,
		{ ...scan, status: "delivered" },
	];
	const expected = result(...rows);
	assert.equal(expected.decision, "review");
	assert.deepEqual(expected.evidenceRefs, ["e_1", "e_2", "e_4"]);
	let seed = 73;
	for (let run = 0; run < 100; run++) {
		for (let i = rows.length - 1; i > 0; i--) {
			seed = (seed * 16_807) % 2_147_483_647;
			const j = seed % (i + 1);
			[rows[i], rows[j]] = [rows[j], rows[i]];
		}
		assert.deepEqual(result(...rows), expected);
	}
});
test("fatal UTF8", () =>
	assert.throws(() => parseInput(new Uint8Array([255]))));
