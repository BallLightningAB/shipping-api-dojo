import type { ErrorEvent, EventHint } from "@sentry/tanstackstart-react";

export function diagnosticTags(
	context?: Record<string, unknown>
): Record<string, string>;
export function scrubSentryEvent(
	event: ErrorEvent,
	hint?: EventHint
): ErrorEvent | null;
export function diagnosticOptions(config: {
	dsn: string;
	environment: string;
	release?: string;
}): {
	dsn: string;
	environment: string;
	release?: string;
	beforeSend: typeof scrubSentryEvent;
	beforeSendTransaction: () => null;
	integrations: <T extends { name: string }>(defaults: T[]) => T[];
	enableLogs: false;
	enableMetrics: false;
	sendClientReports: false;
	sendDefaultPii: false;
	tracePropagationTargets: never[];
};
