export const statuses = [
	"pre_transit",
	"in_transit",
	"out_for_delivery",
	"delivered",
	"exception",
	"returned",
	"unknown",
] as const;
const status = { type: "string", enum: statuses };
const ref = (prefix: string) => ({
	type: "string",
	pattern: `^${prefix}_[a-z0-9]{1,24}$`,
	maxLength: 26,
});
const timestampSchema = {
	type: "string",
	format: "date-time",
	pattern:
		"^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:[.][0-9]{1,3})?(?:Z|[+-][0-9]{2}:[0-9]{2})$",
};
function record<T extends Record<string, object>>(properties: T) {
	return {
		type: "object",
		additionalProperties: false,
		properties,
		required: Object.keys(properties),
	};
}
const envelope = {
	schemaVersion: { type: "string", const: "1" },
	batchRef: ref("b"),
	shipmentRef: ref("s"),
};
export const inputSchema = record({
	...envelope,
	leg: { type: "string", enum: ["outbound", "return"] },
	snapshot: record({ status, asOf: timestampSchema }),
	events: {
		type: "array",
		minItems: 1,
		maxItems: 100,
		items: record({
			ref: ref("e"),
			status,
			occurredAt: timestampSchema,
			receivedAt: timestampSchema,
		}),
	},
});
export const outputSchema = record({
	...envelope,
	ruleVersion: { type: "string", const: "1.0.0" },
	scope: { type: "string", const: "provided_batch" },
	decision: { type: "string", enum: ["review", "refresh", "preserve"] },
	reasons: { type: "array", uniqueItems: true, items: { type: "string" } },
	evidenceRefs: { type: "array", uniqueItems: true, items: ref("e") },
	receivedCount: { type: "integer", minimum: 1, maximum: 100 },
	distinctEventCount: { type: "integer", minimum: 1, maximum: 100 },
});
export const openapi = {
	openapi: "3.1.0",
	servers: [
		{
			url: "http://127.0.0.1:43192",
			description:
				"Start node server.ts locally. Do not send shipments to the documentation host.",
		},
	],
	info: {
		title: "Shipping tracking replay auditor",
		version: "1.0.0",
		description:
			"Read-only audit of a redacted single shipment leg. No carrier lookup or status changes. Local use only.",
	},
	paths: {
		"/v1/audit": {
			post: {
				operationId: "audit_tracking_replay",
				summary:
					"Check duplicate and out-of-order scans against a trusted snapshot",
				requestBody: {
					required: true,
					content: { "application/json": { schema: inputSchema } },
				},
				responses: {
					"200": {
						description: "Advice limited to this supplied batch",
						content: { "application/json": { schema: outputSchema } },
					},
					"400": { description: "Invalid input" },
					"413": { description: "Body exceeds 65536 bytes" },
					"415": { description: "Expected application/json" },
				},
			},
		},
	},
};
