import * as Sentry from "@sentry/tanstackstart-react";

import { diagnosticOptions } from "./lib/observability/sentry-scrubber.mjs";

/**
 * Client-side Sentry bootstrap.
 *
 * Imported as a side effect from `src/client.tsx`. Installs Sentry only when
 * the deployment explicitly enables diagnostics, supplies a DSN and runs in a
 * browser environment, otherwise it is a no-op. This gate keeps local
 * development, CI, and preview environments Sentry-free by default and
 * prevents a duplicate init on the server where `instrument.server.mjs` is
 * the canonical bootstrap path.
 *
 * Tracing and Session Replay are disabled, per the issue #26
 * Free-tier posture.
 */

const dsn = import.meta.env.VITE_SENTRY_DSN;
const isBrowser = typeof window !== "undefined";

if (
	dsn &&
	isBrowser &&
	import.meta.env.VITE_ENABLE_CLIENT_DIAGNOSTICS === "true"
) {
	const environmentFromEnv = import.meta.env.VITE_SENTRY_ENVIRONMENT;
	const releaseFromEnv = import.meta.env.VITE_SENTRY_RELEASE;
	Sentry.init(
		diagnosticOptions({
			dsn,
			environment:
				typeof environmentFromEnv === "string"
					? environmentFromEnv
					: "development",
			release: typeof releaseFromEnv === "string" ? releaseFromEnv : undefined,
		})
	);
}
