import * as Sentry from "@sentry/tanstackstart-react";
import { diagnosticOptions } from "./src/lib/observability/sentry-scrubber.mjs";

// Optional Node preload for deployments that initialize before the app bundle.
const dsn = process.env.SENTRY_DSN;
if (dsn) {
	Sentry.init(
		diagnosticOptions({
			dsn,
			environment: process.env.SENTRY_ENVIRONMENT ?? "development",
			release: process.env.SENTRY_RELEASE,
		})
	);
}
