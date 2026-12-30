import { createFileRoute } from "@tanstack/react-router";
import { and, eq } from "drizzle-orm";

import { getAuthEnv } from "@/lib/auth/env";
import { getDb } from "@/lib/db/client";
import { emailEvents, user } from "@/lib/db/schema";
import {
	extractResendEmailFields,
	isTrackedResendEventType,
	parseResendWebhookEvent,
	verifyResendWebhookSignature,
} from "@/lib/email/resend-events";
import { captureException } from "@/lib/observability/logger";

export const Route = createFileRoute("/api/webhooks/resend")({
	server: {
		handlers: {
			POST: async ({ request }) => {
				try {
					return await handleResendWebhook(request);
				} catch {
					// Don't send untrusted bodies or driver errors to logs or diagnostics.
					captureException(new Error("Resend webhook processing failed"), {
						operation: "resend_webhook",
						route: "/api/webhooks/resend",
					});
					return new Response("Webhook processing failed", { status: 500 });
				}
			},
		},
	},
});

async function handleResendWebhook(request: Request) {
	const env = getAuthEnv();
	if (!env.RESEND_WEBHOOK_SECRET?.trim()) {
		return new Response("Webhook unavailable", { status: 503 });
	}
	const payload = await request.text();

	if (
		!verifyResendWebhookSignature({
			headers: request.headers,
			payload,
			secret: env.RESEND_WEBHOOK_SECRET,
		})
	) {
		return new Response("Invalid webhook signature", { status: 401 });
	}

	const event = parseResendWebhookEvent(payload);
	if (!isTrackedResendEventType(event.type)) {
		return new Response(JSON.stringify({ ignored: true, ok: true }), {
			headers: { "content-type": "application/json" },
			status: 200,
		});
	}

	const fields = extractResendEmailFields(event);
	const providerEventId =
		fields.providerEventId || request.headers.get("svix-id");
	const db = getDb();

	if (providerEventId) {
		const [existingEvent] = await db
			.select({ id: emailEvents.id })
			.from(emailEvents)
			.where(
				and(
					eq(emailEvents.provider, "resend"),
					eq(emailEvents.providerEventId, providerEventId),
					eq(emailEvents.eventType, event.type)
				)
			)
			.limit(1);

		if (existingEvent) {
			return new Response(JSON.stringify({ idempotent: true, ok: true }), {
				headers: { "content-type": "application/json" },
				status: 200,
			});
		}
	}

	// A provider tag alone is insufficient to expose an address in someone's export.
	const [owner] =
		fields.userId && fields.recipient
			? await db
					.select({ id: user.id })
					.from(user)
					.where(
						and(eq(user.id, fields.userId), eq(user.email, fields.recipient))
					)
					.limit(1)
			: [];
	await db.insert(emailEvents).values({
		eventType: event.type,
		occurredAt: fields.occurredAt,
		payload: {},
		provider: "resend",
		providerEventId,
		recipient: fields.recipient,
		userId: owner?.id ?? null,
	});

	return new Response(JSON.stringify({ ok: true }), {
		headers: { "content-type": "application/json" },
		status: 200,
	});
}
