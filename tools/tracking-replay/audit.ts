import { inputSchema, statuses } from "./schema.ts";
export const limit = 65_536;
type Status = (typeof statuses)[number];
type Row = Record<string, unknown>;
function requireValid(value: unknown): asserts value {
	if (!value) {
		throw new Error("invalid_input");
	}
}
function exact(value: unknown, keys: string[]): asserts value is Row {
	requireValid(
		typeof value === "object" &&
			value !== null &&
			!Array.isArray(value) &&
			Object.keys(value).length === keys.length &&
			keys.every((key) => Object.hasOwn(value, key))
	);
}
function reference(value: unknown, pattern: string) {
	requireValid(typeof value === "string" && new RegExp(pattern).test(value));
	return value;
}
function asStatus(value: unknown) {
	const found = statuses.find((s) => s === value);
	requireValid(found);
	return found;
}
const props = inputSchema.properties;
const datePattern = new RegExp(props.snapshot.properties.asOf.pattern);
function instant(value: unknown) {
	requireValid(typeof value === "string" && datePattern.test(value));
	const date = value.slice(0, 10);
	const time = Date.parse(value);
	requireValid(
		Number.isFinite(time) &&
			Number(value.slice(11, 13)) < 24 &&
			new Date(date).toISOString().slice(0, 10) === date &&
			!value.endsWith("-00:00")
	);
	return time;
}
function event(raw: unknown) {
	exact(raw, props.events.items.required);
	return {
		ref: reference(raw.ref, props.events.items.properties.ref.pattern),
		status: asStatus(raw.status),
		at: instant(raw.occurredAt),
		received: instant(raw.receivedAt),
	};
}
export function audit(raw: unknown) {
	exact(raw, inputSchema.required);
	requireValid(
		raw.schemaVersion === "1" &&
			(raw.leg === "outbound" || raw.leg === "return")
	);
	const batchRef = reference(raw.batchRef, props.batchRef.pattern);
	const shipmentRef = reference(raw.shipmentRef, props.shipmentRef.pattern);
	exact(raw.snapshot, props.snapshot.required);
	const at = instant(raw.snapshot.asOf);
	const current = asStatus(raw.snapshot.status);
	requireValid(
		Array.isArray(raw.events) &&
			raw.events.length > 0 &&
			raw.events.length <= 100
	);
	const events = Array.from(raw.events, event);
	const reasons = new Set<string>();
	const refs = new Set<string>();
	function flag(reason: string, ref: string) {
		reasons.add(reason);
		refs.add(ref);
	}
	if (current === "unknown") {
		reasons.add("unknown_status");
	}
	const byId = new Map<string, Set<string>>();
	const byTime = new Map<number, Set<Status>>([[at, new Set([current])]]);
	for (const e of events) {
		const seen = byId.get(e.ref) ?? new Set<string>();
		const fingerprint = `${e.status}@${e.at}`;
		if (seen.has(fingerprint)) {
			flag("duplicate_event", e.ref);
		}
		seen.add(fingerprint);
		byId.set(e.ref, seen);
		const group = byTime.get(e.at) ?? new Set<Status>();
		group.add(e.status);
		byTime.set(e.at, group);
	}
	collectEvidence(events, byId, byTime, flag, at, current);
	const review = [
		"clock_conflict",
		"unknown_status",
		"conflicting_id",
		"simultaneous_conflict",
	].some((k) => reasons.has(k));
	let decision: "review" | "preserve" | "refresh" = reasons.has("newer_status")
		? "refresh"
		: "preserve";
	if (review) {
		decision = "review";
	}
	return {
		schemaVersion: "1",
		ruleVersion: "1.0.0",
		batchRef,
		shipmentRef,
		decision,
		reasons: Array.from(reasons).sort(),
		evidenceRefs: Array.from(refs).sort(),
		receivedCount: events.length,
		distinctEventCount: byId.size,
		scope: "provided_batch",
	};
}
export type Report = ReturnType<typeof audit>;
export function parseInput(data: Uint8Array) {
	requireValid(data.length <= limit);
	return audit(
		JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(data))
	);
}
function collectEvidence(
	events: ReturnType<typeof event>[],
	byId: Map<string, Set<string>>,
	byTime: Map<number, Set<Status>>,
	flag: (reason: string, ref: string) => void,
	at: number,
	current: Status
) {
	for (const e of events) {
		if (byId.get(e.ref)?.size !== 1) {
			flag("conflicting_id", e.ref);
		}
		if (byTime.get(e.at)?.size !== 1) {
			flag("simultaneous_conflict", e.ref);
		}
		if (e.status === "unknown") {
			flag("unknown_status", e.ref);
		}
		if (e.received < e.at) {
			flag("clock_conflict", e.ref);
		}
		if (e.status !== current) {
			if (e.at > at) {
				flag("newer_status", e.ref);
			}
			if (e.at < at && e.received > at) {
				flag("late_scan", e.ref);
			}
		}
	}
}
