import { createFileRoute, Link } from "@tanstack/react-router";
import { SUPPORT_EMAIL } from "@/content/legal";
import { generateCanonical, generateMeta } from "@/lib/seo/meta";
import { breadcrumbScripts } from "@/lib/seo/structured-data";

export const Route = createFileRoute("/plans")({
	head: () => {
		const title = "Plans for Shipping API Training";
		const description =
			"Use the free shipment tracking webhook auditor, REST and SOAP lessons and incident practice. Check existing account access.";

		return {
			meta: [
				...generateMeta({
					title,
					description,
					url: "/plans",
					image: "/og-home.png",
					imageAlt: "Shipping API Dojo free learning and agent tools.",
					type: "website",
				}),
			],
			links: [generateCanonical("/plans")],
			scripts: breadcrumbScripts([
				{ name: "Home", url: "/" },
				{ name: "Plans", url: "/plans" },
			]),
		};
	},
	component: PlansPage,
});

function PlansPage() {
	return (
		<div className="container mx-auto max-w-3xl space-y-8 px-4 py-16">
			<h1>Plans for shipping API training</h1>
			<section className="space-y-4 rounded-lg border p-6">
				<h2>Free</h2>
				<p>
					Check duplicate and out-of-order shipment webhooks in your browser or
					with a local agent. No account, payment or carrier credentials are
					required.
				</p>
				<a
					className="text-bl-red underline"
					href="https://replay.apidojo.app/agents/tracking-replay.html"
					referrerPolicy="no-referrer"
				>
					Open the tracking webhook auditor
				</a>
				<p>
					Practice with{" "}
					<Link className="underline" to="/learn/rest">
						REST lessons
					</Link>
					,{" "}
					<Link className="underline" to="/learn/soap">
						SOAP lessons
					</Link>{" "}
					and the{" "}
					<Link className="underline" to="/arena">
						incident arena
					</Link>
					.
				</p>
			</section>
			<section className="space-y-4">
				<h2>Existing accounts</h2>
				<p>
					New paid subscriptions are paused. Check your existing access in{" "}
					<Link className="underline" to="/settings">
						settings
					</Link>
					. For billing or cancellation help, email{" "}
					<a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>
						{SUPPORT_EMAIL}
					</a>
					.
				</p>
				<Link className="underline" to="/privacy">
					Privacy
				</Link>
			</section>
		</div>
	);
}
