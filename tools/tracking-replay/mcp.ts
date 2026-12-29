import { once } from "node:events";
import { audit, limit } from "./audit.ts";
import { inputSchema, outputSchema } from "./schema.ts";

const tool = {
	name: "audit_tracking_replay",
	description:
		"Audit a batch of 1–100 redacted tracking webhook events for one shipment leg against a trusted snapshot. Return preserve, refresh or review with evidence for repeated IDs, conflicts and late scans. Advice only. No live lookup, authentication, purchases, refunds or status changes.",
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
const protocols = ["2025-11-25", "2025-06-18"];
type Id = string | number | null;
const failure = (id: Id, code: number, message: string) => ({
	jsonrpc: "2.0",
	id,
	error: { code, message },
});
const success = (id: Id, result: object) => ({ jsonrpc: "2.0", id, result });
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
	switch (method) {
		case "initialize": {
			const requested = isMessageObject(params) ? params.protocolVersion : null;
			return success(id, {
				protocolVersion: protocols.find((p) => p === requested) ?? protocols[0],
				capabilities: { tools: {} },
				serverInfo: { name: "shipping-replay-auditor", version: "1.0.0" },
			});
		}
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
