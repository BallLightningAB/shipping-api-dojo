import { once } from "node:events";
import { audit, limit } from "./audit.ts";
import { inputSchema, outputSchema } from "./schema.ts";

const tool = {
	name: "audit_tracking_replay",
	description:
		"Check 1–100 redacted shipment tracking webhooks for one leg against a trusted snapshot. Call once per batch. Duplicate = same event ref, status and occurrence time. Return preserve, refresh or review with evidence for repeated IDs, conflicts and late scans. Advice only. No live lookup, authentication, purchases, refunds or status changes.",
	inputSchema,
	outputSchema,
	annotations: {
		readOnlyHint: true,
		destructiveHint: false,
		idempotentHint: true,
		openWorldHint: false,
	},
};
function isMessageObject(v: unknown): v is Record<string, unknown> {
	return typeof v === "object" && v !== null && !Array.isArray(v);
}
const modernVersion = "2026-07-28";
const serverInfo = { name: "shipping-replay-auditor", version: "1.1.0" };
const capabilities = { tools: {} };
const cacheHints = { ttlMs: 300_000, cacheScope: "public" };
const protocolKey = "io.modelcontextprotocol/protocolVersion";
const capabilityKey = "io.modelcontextprotocol/clientCapabilities";
const identity = { "io.modelcontextprotocol/serverInfo": serverInfo };
let legacyInitialized = false;
const protocols = ["2025-11-25", "2025-06-18"];
type Id = string | number | null;
const failure = (id: Id, code: number, message: string) => ({
	jsonrpc: "2.0",
	id,
	error: { code, message },
});
const success = (id: Id, result: object) => ({ jsonrpc: "2.0", id, result });
function modernRequest(
	id: string | number,
	method: string,
	params: unknown,
	meta: unknown
) {
	if (
		!isMessageObject(meta) ||
		typeof meta[protocolKey] !== "string" ||
		!isMessageObject(meta[capabilityKey])
	) {
		return failure(
			id,
			-32_602,
			"Missing protocol version or client capabilities"
		);
	}
	const requested = meta[protocolKey];
	if (requested !== modernVersion) {
		return {
			jsonrpc: "2.0",
			id,
			error: {
				code: -32_022,
				message: "Unsupported protocol version",
				data: { supported: [modernVersion], requested },
			},
		};
	}
	if (method === "server/discover") {
		return success(id, {
			supportedVersions: [modernVersion],
			capabilities,
			_meta: identity,
			...cacheHints,
			instructions:
				"Use audit_tracking_replay separately for each redacted shipment leg. Never send tracking numbers, addresses or credentials.",
		});
	}
	if (method === "tools/list") {
		return success(id, { tools: [tool], _meta: identity, ...cacheHints });
	}
	const response = dispatch(id, method, params);
	if ("error" in response) {
		return response;
	}
	return success(id, { ...response.result, _meta: identity });
}
function invoke(id: Id, params: unknown) {
	if (!isMessageObject(params) || params.name !== tool.name) {
		return failure(id, -32_602, "Unknown tool");
	}
	try {
		const args = params.arguments;
		if (
			!isMessageObject(args) ||
			Buffer.byteLength(JSON.stringify(args)) > limit
		) {
			throw new Error("Invalid input");
		}
		const report = audit(args);
		return success(id, {
			isError: false,
			structuredContent: report,
			content: [{ type: "text", text: JSON.stringify(report) }],
		});
	} catch {
		return success(id, {
			isError: true,
			content: [{ type: "text", text: "invalid_input" }],
		});
	}
}
function handle(msg: unknown) {
	if (
		!isMessageObject(msg) ||
		msg.jsonrpc !== "2.0" ||
		typeof msg.method !== "string"
	) {
		return failure(null, -32_600, "Invalid request");
	}
	const { id, method, params } = msg;
	if (id === undefined) {
		return;
	}
	if (typeof id !== "string" && typeof id !== "number") {
		return failure(null, -32_600, "Invalid request");
	}
	if (method === "initialize") {
		const requested = isMessageObject(params) ? params.protocolVersion : null;
		legacyInitialized = true;
		return success(id, {
			protocolVersion: protocols.find((p) => p === requested) ?? protocols[0],
			capabilities,
			serverInfo,
		});
	}
	const meta = isMessageObject(params) ? params._meta : undefined;
	const hasVersion =
		isMessageObject(meta) && (protocolKey in meta || capabilityKey in meta);
	if (method === "server/discover" || hasVersion || !legacyInitialized) {
		return modernRequest(id, method, params, meta);
	}
	return dispatch(id, method, params);
}
function dispatch(id: string | number, method: string, params: unknown) {
	switch (method) {
		case "tools/list":
			return success(id, { tools: [tool] });
		case "tools/call":
			return invoke(id, params);
		case "ping":
			return success(id, {});
		default:
			return failure(id, -32_601, "Method not found");
	}
}
const maxLine = limit + 4096;
const buffer = Buffer.alloc(maxLine);
let bytes = 0;
function processLine() {
	if (bytes > maxLine) {
		return failure(null, -32_600, "Too large");
	}
	try {
		return handle(
			JSON.parse(
				new TextDecoder("utf-8", { fatal: true }).decode(
					buffer.subarray(0, bytes)
				)
			)
		);
	} catch {
		return failure(null, -32_700, "Parse error");
	}
}
for await (const chunk of process.stdin) {
	for (const byte of chunk) {
		if (byte === 10) {
			const response = processLine();
			bytes = 0;
			if (response && !process.stdout.write(`${JSON.stringify(response)}\n`)) {
				await once(process.stdout, "drain");
			}
		} else if (bytes <= maxLine) {
			if (bytes < maxLine) {
				buffer[bytes] = byte;
			}
			bytes++;
		}
	}
}
