import * as Sentry from "@sentry/tanstackstart-react";
import { describe, expect, it } from "vitest";
import { diagnosticOptions, scrubSentryEvent } from "./sentry-scrubber.mjs";

const secret = "synthetic@example.invalid";
const eventId = "a".repeat(32);
const options = diagnosticOptions({
	dsn: "https://synthetic@ingest.example.invalid/1",
	environment: "test",
	release: "test-release",
});

describe("diagnostic privacy", () => {
	it("rebuilds automatic exceptions without copying arbitrary fields or changing the input", () => {
		const event = {
			type: undefined,
			event_id: eventId,
			user: { email: secret, ip_address: "127.0.0.1" },
			request: {
				method: "POST",
				url: `/lesson/${secret}`,
				headers: { authorization: secret },
				data: { email: secret },
			},
			contexts: { trace: { trace_id: secret, span_id: secret } },
			breadcrumbs: [{ message: secret }],
			message: secret,
			transaction: secret,
			exception: {
				values: [
					{
						type: secret,
						value: secret,
						stacktrace: {
							frames: [{ filename: secret, vars: { email: secret } }],
						},
					},
					{ value: secret },
				],
			},
			tags: {
				operation: "account_privacy_export",
				route: "/settings",
				release: secret,
			},
			extra: { payload: secret },
			fingerprint: [secret],
			environment: secret,
			release: secret,
			futureField: secret,
		};
		const clean = options.beforeSend(event, {});
		expect(clean).toStrictEqual({
			type: undefined,
			event_id: eventId,
			environment: "test",
			release: "test-release",
			level: "error",
			tags: { operation: "account_privacy_export", route: "/settings" },
			fingerprint: ["shipping-api-dojo", "account_privacy_export", "/settings"],
			exception: {
				values: [
					{ type: "Error", value: "Shipping API Dojo operation failed" },
				],
			},
		});
		expect(event.user.email).toBe(secret);
	});
	it("drops dynamic identifiers, route values and exception text", () => {
		const clean = scrubSentryEvent({
			type: undefined,
			event_id: secret,
			tags: {
				route: `/settings?user=${secret}`,
				operation: secret,
				side: secret,
			},
			message: secret,
		});
		expect(clean?.tags).toEqual({});
		expect(clean?.fingerprint).toEqual([
			"shipping-api-dojo",
			"automatic",
			"unknown",
		]);
		expect(JSON.stringify(clean)).not.toContain(secret);
	});
	it("rejects events with out-of-band attachments", () => {
		expect(
			options.beforeSend(
				{ type: undefined },
				{ attachments: [{ filename: "data.txt", data: secret }] }
			)
		).toBeNull();
	});
	it("rejects transactions and disables propagation and extra reporting", () => {
		expect(options.beforeSendTransaction()).toBeNull();
		expect(
			options.integrations([
				{ name: "ProcessSession" },
				{ name: "BrowserSession" },
				{ name: "GlobalHandlers" },
			])
		).toEqual([{ name: "GlobalHandlers" }]);
		expect(options.tracePropagationTargets).toEqual([]);
		expect(options).not.toHaveProperty("tracesSampleRate");
		expect(options.enableLogs).toBe(false);
		expect(options.enableMetrics).toBe(false);
		expect(options.sendClientReports).toBe(false);
		expect(options.sendDefaultPii).toBe(false);
	});
	it("delivers a scrubbed envelope through the installed SDK without contacting a provider", async () => {
		const envelopes: string[] = [];
		Sentry.init({
			...options,
			defaultIntegrations: false,
			transport: () => ({
				send(envelope: unknown) {
					envelopes.push(JSON.stringify(envelope));
					return Promise.resolve({ statusCode: 200 });
				},
				flush() {
					return Promise.resolve(true);
				},
			}),
		});
		try {
			Sentry.captureException(new Error(secret), {
				tags: { operation: "resolve_entitlements", route: secret },
				extra: { email: secret },
			});
			await Sentry.flush(2000);
			expect(envelopes).toHaveLength(1);
			expect(envelopes[0]).toContain("resolve_entitlements");
			expect(envelopes[0]).not.toContain(secret);
		} finally {
			await Sentry.close(2000);
		}
	});
});
