// Native ESM also runs before the app bundle in the Node preload.
// Keep values static too. A route or operation can otherwise carry identifiers.
const labels = new Map([
	[
		"operation",
		new Set([
			"account_privacy_export",
			"resolve_entitlements",
			"resolve_practice_seed",
			"sync_signed_in_progress",
			"run_signed_in_progress_sync",
			"write_signed_in_progress",
			"creem_webhook",
			"resend_webhook",
		]),
	],
	[
		"route",
		new Set([
			"/settings",
			"/arena",
			"/lesson/$slug",
			"/api/webhooks/creem",
			"/api/webhooks/resend",
			"practice",
			"client",
		]),
	],
	["fallbackTier", new Set(["free"])],
]);

export function diagnosticTags(context = {}) {
	const tags = {};
	for (const [key, allowed] of labels) {
		const value = context[key];
		if (typeof value === "string" && allowed.has(value)) {
			tags[key] = value;
		}
	}
	return tags;
}

const eventId = /^[a-f0-9]{32}$/;

// Rebuild the event from known fields. The SDK appends attachments separately.
export function scrubSentryEvent(event, hint) {
	if (hint?.attachments?.length) {
		return null;
	}
	const tags = diagnosticTags(event.tags);
	const operation = tags.operation ?? "automatic";
	return {
		...(typeof event.event_id === "string" && eventId.test(event.event_id)
			? { event_id: event.event_id }
			: {}),
		type: undefined,
		level: "error",
		exception: {
			values: [{ type: "Error", value: "Shipping API Dojo operation failed" }],
		},
		fingerprint: ["shipping-api-dojo", operation, tags.route ?? "unknown"],
		tags,
	};
}

export function diagnosticOptions({ dsn, environment, release }) {
	return {
		dsn,
		environment,
		release,
		beforeSend(event, hint) {
			const clean = scrubSentryEvent(event, hint);
			return clean && { ...clean, environment, release };
		},
		beforeSendTransaction: () => null,
		integrations: (defaults) =>
			defaults.filter(
				({ name }) => name !== "BrowserSession" && name !== "ProcessSession"
			),
		enableLogs: false,
		enableMetrics: false,
		sendClientReports: false,
		sendDefaultPii: false,
		tracePropagationTargets: [],
	};
}
