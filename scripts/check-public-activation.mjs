import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const origin = "https://shipping.apidojo.app";
const guide = "https://replay.apidojo.app/agents/tracking-replay.html";
const contact = "mailto:info@balllightning.cloud";
const routes = new Map([
	["/", [guide]],
	["/plans", [guide, "/settings", contact]],
	["/learn/rest", []],
	["/learn/soap", []],
	["/learn/cross-track", []],
	["/lesson/rest-1-http-semantics", []],
	["/arena", []],
	["/wiki", []],
	["/directory", []],
	["/privacy", [guide, "/settings", "/cookies", "https://www.imy.se/en/"]],
	["/cookies", ["/privacy"]],
	["/settings", ["/privacy", "/cookies"]],
]);

// No session, script execution, linked resource loading or redirect following.
for (const [path, links] of routes) {
	const response = await fetch(origin + path, {
		redirect: "error",
		signal: AbortSignal.timeout(15_000),
	});
	assert.equal(response.status, 200, path);
	assert.ok(!response.headers.has("set-cookie"), `${path} set a cookie`);
	const { window } = new JSDOM(await response.text());
	const main = window.document.querySelector("main");
	assert.ok(
		main?.querySelector("h1")?.textContent.trim(),
		`${path} lacks a heading`
	);
	const targets = new Set(
		Array.from(main.querySelectorAll("a[href]"), (a) => a.getAttribute("href"))
	);
	for (const link of links) {
		assert.ok(targets.has(link), `${path} lacks ${link}`);
	}
	if (path === "/plans") {
		assert.ok(main.textContent.includes("New paid subscriptions are paused."));
		for (const href of targets) {
			const url = new URL(href, origin);
			assert.ok(
				url.origin === origin || url.href === guide || url.href === contact,
				"Unexpected external plans link"
			);
		}
		assert.equal(
			main.querySelector("form, iframe"),
			null,
			"Unexpected embedded checkout"
		);
	}
	if (path === "/settings" || path === "/privacy") {
		assert.ok(
			targets.has(
				`${contact}?subject=Shipping%20API%20Dojo%20deletion%20request`
			),
			`${path} lacks deletion contact`
		);
	}
	window.close();
}
console.log(`${routes.size} anonymous public routes passed`);
