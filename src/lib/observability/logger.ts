import * as Sentry from "@sentry/tanstackstart-react";

import { initServerSentryOnce } from "./sentry-init";

// Initialize server-side Sentry at module load time so the first captured
// exception on Vercel Functions or local dev already has a live Sentry
// client to forward to. This is a no-op in the browser (handled by
// `src/instrument.client.ts`) and a no-op when `SENTRY_DSN` is absent.
initServerSentryOnce();

export type ObservabilityContext = Record<
	string,
	boolean | number | string | null | undefined
>;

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

/** Report only fixed labels. Never serialize the thrown value, cause or stack. */
export function captureException(
	_error: unknown,
	context: ObservabilityContext = {}
) {
	const tags: Record<string, string> = {};
	for (const [key, allowed] of labels) {
		const value = context[key];
		if (typeof value === "string" && allowed.has(value)) {
			tags[key] = value;
		}
	}
	console.error("[observability] exception", { context: tags });
	if (!Sentry.getClient()) {
		return;
	}
	Sentry.withScope((scope) => {
		for (const [key, value] of Object.entries(tags)) {
			scope.setTag(key, value);
		}
		Sentry.captureException(new Error("Shipping API Dojo operation failed"));
	});
}
