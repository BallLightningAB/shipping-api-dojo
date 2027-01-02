import { createFileRoute, Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	privacyOverviewSections,
	retentionSummaryItems,
	SUPPORT_CONTACT_LABEL,
	SUPPORT_EMAIL,
} from "@/content/legal";
import { generateCanonical, generateMeta } from "@/lib/seo/meta";

export const Route = createFileRoute("/privacy")({
	head: () => ({
		meta: [
			...generateMeta({
				title: "Privacy Policy",
				description:
					"Privacy policy for Shipping API Dojo covering account data, anonymous browser progress, billing records, and transactional email.",
				url: "/privacy",
			}),
		],
		links: [generateCanonical("/privacy")],
	}),
	component: PrivacyPolicyPage,
});

function PrivacyPolicyPage() {
	const deletionMailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
		"Shipping API Dojo deletion request"
	)}`;
	const privacyMailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
		"Shipping API Dojo privacy request"
	)}`;

	return (
		<div className="container mx-auto max-w-4xl px-4 py-16">
			<div className="mb-10 space-y-4">
				<p className="font-mono text-bl-red text-sm uppercase tracking-[0.2em]">
					Legal
				</p>
				<h1>Privacy Policy</h1>
				<p className="max-w-3xl text-lg text-muted-foreground">
					Updated 30 December 2026. The tracking replay tool checks events
					locally. This notice covers page requests, learning progress, accounts
					and support at shipping.apidojo.app.
				</p>
			</div>

			<div className="mb-12 grid gap-4 md:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Controller and contact</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3 text-sm text-muted-foreground">
						<p>
							Ball Lightning AB, Mölndal, Sweden (559406-1896, VAT
							SE559406189601), is the data controller. Privacy and support
							requests currently route through{" "}
							<a
								className="text-bl-red hover:underline"
								href={`mailto:${SUPPORT_EMAIL}`}
							>
								{SUPPORT_EMAIL}
							</a>
							.
						</p>
						<p>
							Please send only what we need to identify the account or request.
							Never email passwords, tracking numbers or raw webhooks.
						</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle>Agent and browser tools</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3 text-sm text-muted-foreground">
						<p>
							The{" "}
							<a
								className="underline"
								href="https://replay.apidojo.app/agents/tracking-replay.html"
								referrerPolicy="no-referrer"
							>
								tracking auditor
							</a>{" "}
							runs in the page or locally on your device. It does not send audit
							inputs to us or save them in site storage. Loading the page still
							makes a web request. The standalone host receives connection
							metadata. See its{" "}
							<a
								className="underline"
								href="https://replay.apidojo.app/#hosting"
								referrerPolicy="no-referrer"
							>
								hosting notice
							</a>{" "}
							for log retention and international delivery details.
						</p>
						<p>
							Your agent, browser and chat provider may keep their own history.
							Use synthetic data or redact locally first. Temporary references
							may still be personal data. Keep inputs out of URLs.
						</p>
					</CardContent>
				</Card>
			</div>

			<section className="mb-12">
				<h2 className="mb-4 text-2xl">What we process</h2>
				<div className="space-y-4">
					{privacyOverviewSections.map((section) => (
						<Card key={section.title}>
							<CardHeader>
								<CardTitle>{section.title}</CardTitle>
								<p className="text-sm text-muted-foreground">
									{section.summary}
								</p>
							</CardHeader>
							<CardContent>
								<ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
									{section.details.map((detail) => (
										<li key={detail}>{detail}</li>
									))}
								</ul>
							</CardContent>
						</Card>
					))}
				</div>
			</section>

			<section className="mb-12">
				<h2 className="mb-4 text-2xl">How we use the data</h2>
				<div className="prose prose-cream max-w-none">
					<ul>
						<li>
							<strong>Contract (GDPR Art. 6(1)(b)).</strong> We use the account
							details you supply, sign-in messages, progress and applicable
							subscription details to deliver features you request. Without the
							required email address we cannot provide an account. Public tools
							work without one.
						</li>
						<li>
							<strong>Legitimate interests (Art. 6(1)(f)).</strong> We use
							request metadata, error reports, delivery events and support
							correspondence to operate and secure the site, investigate faults,
							answer questions and prevent abuse.
						</li>
						<li>
							<strong>Legal obligations (Art. 6(1)(c)).</strong> We handle
							privacy requests and keep records required by accounting and tax
							law.
						</li>
					</ul>
				</div>
			</section>

			<section className="mb-12">
				<h2 className="mb-4 text-2xl">Services and software</h2>
				<div className="prose prose-cream max-w-none">
					<ul>
						<li>
							<strong>Better Auth</strong> is the software we use inside the app
							to manage accounts and sessions.
						</li>
						<li>
							<strong>Vercel</strong> delivers pages and runs the app. Requests
							can include your IP address, URL, time and browser information.
							Server errors may generate diagnostic reports through{" "}
							<strong>Sentry</strong>. We use fixed error descriptions and
							predefined operation and route labels. We remove request details,
							original messages and stack traces from error reports before
							sending them. Reports can include a unique event ID and software
							version. Browser diagnostics are off unless we explicitly enable
							them in a site build with a reporting destination.
						</li>
						<li>
							<strong>Neon (Frankfurt)</strong> stores account, progress,
							entitlement, billing-event, and email-event records used by the
							product.
						</li>
						<li>
							<strong>Creem</strong> handles subscriptions and payment-provider
							events for paid plans.
						</li>
						<li>
							<strong>Resend</strong> handles transactional email delivery and
							webhook event reporting. Resend stores message content, delivery
							logs and webhook data in the United States. Its{" "}
							<a href="https://resend.com/security/gdpr">
								transfer information
							</a>{" "}
							describes standard contractual clauses and its participation in
							the EU–US Data Privacy Framework.
						</li>
					</ul>
					<p>
						Hosting, support, diagnostics, billing or email providers may
						process information outside the EEA, including in the United States.
						A European database alone does not determine where all processing
						occurs. Contact us for the countries, applicable transfer safeguards
						and how to obtain a copy.
					</p>
				</div>
			</section>

			<section className="mb-12">
				<h2 className="mb-4 text-2xl">Retention summary</h2>
				<div className="space-y-4">
					{retentionSummaryItems.map((item) => (
						<Card key={item.category}>
							<CardHeader>
								<CardTitle>{item.category}</CardTitle>
								<p className="text-sm text-muted-foreground">
									{item.retention}
								</p>
							</CardHeader>
							<CardContent>
								<ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
									{item.notes.map((note) => (
										<li key={note}>{note}</li>
									))}
								</ul>
							</CardContent>
						</Card>
					))}
				</div>
			</section>

			<section className="mb-12">
				<h2 className="mb-4 text-2xl">Your rights and requests</h2>
				<div className="prose prose-cream max-w-none">
					<p>
						You can use the <Link to="/settings">settings page</Link> to manage
						local browser progress and, once signed in, to reach account-related
						privacy actions as they are exposed in-product.
					</p>
					<p>
						For access, export, correction, deletion, or retention questions,
						contact {SUPPORT_CONTACT_LABEL} at{" "}
						<a href={privacyMailto}>{SUPPORT_EMAIL}</a>. Deletion requests are
						reviewed manually. We check login and recovery records, practice
						data, progress and merge history, certificates, access rights,
						subscriptions, billing records and email events.
					</p>
					<p>
						You may also request restriction or portability where applicable,
						object to processing based on legitimate interests and withdraw any
						consent for future processing. We may need to verify your identity.
						We normally respond within one month and will explain any lawful
						extension within that month. You can complain to{" "}
						<a className="underline" href="https://www.imy.se/en/">
							Sweden’s privacy authority IMY
						</a>{" "}
						or your local supervisory authority.
					</p>
					<p>
						Some records may need to be retained even after a deletion request
						is processed where billing, accounting, tax, fraud-prevention, abuse
						prevention, or dispute obligations apply.
					</p>
				</div>
				<div className="mt-4">
					<a className="text-bl-red hover:underline" href={deletionMailto}>
						Email a deletion request
					</a>
				</div>
			</section>

			<section className="border-border border-t pt-8 text-sm text-muted-foreground">
				<p>
					For a storage-specific view of browser storage, cookies, and hosted
					records, see the{" "}
					<Link className="text-bl-red hover:underline" to="/cookies">
						Cookie &amp; Storage Disclosure
					</Link>
					.
				</p>
			</section>
		</div>
	);
}
