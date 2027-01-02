import * as Sentry from "@sentry/tanstackstart-react";

import { initServerSentryOnce } from "./sentry-init";
import { diagnosticTags } from "./sentry-scrubber.mjs";

// Initialize server-side Sentry at module load time so the first captured
// exception on Vercel Functions or local dev already has a live Sentry
// client to forward to. This is a no-op in the browser (handled by
// `src/instrument.client.ts`) and a no-op when `SENTRY_DSN` is absent.
initServerSentryOnce();

export type ObservabilityContext = Record<
	string,
	boolean | number | string | null | undefined
>;

/** Report only fixed labels. Never serialize the thrown value, cause or stack. */
export function captureException(
	_error: unknown,
	context: ObservabilityContext = {}
) {
	const tags = diagnosticTags(context);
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
