import assert from "node:assert/strict";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { buildSite } from "./build-site.ts";
import { invitation } from "./preview-invite.ts";
import scenarios from "./site/agents/tracking-replay/scenarios.json" with {
	type: "json",
};

// Test the generated files without exposing a port or sending a request to a provider.
const mirror = {
	origin: "https://shipping-replay-staging.on.deploybase.dev",
	commit: "a".repeat(40),
};
const fixtures = join(import.meta.dirname, "dist", "browser-fixtures");
await buildSite("deploybase", fixtures);
await buildSite(mirror, fixtures);
const disabled = /Browser access is off/;
const base = "https://preview.invalid/agents/tracking-replay";
const browser = await chromium.launch();
try {
	const invite = await browser.newPage();
	const destinations: string[] = [];
	await invite.route("**/*", (route) => {
		destinations.push(route.request().url());
		return route.fulfill({ body: "Preview" });
	});
	const host = "https://example.previews.deploybase.eu";
	for (const bad of [
		"https://shipping.apidojo.app",
		`${host}.invalid`,
		`${host}/?secret=1`,
		`${host}/foo`,
	]) {
		await assert.rejects(invitation(bad));
	}
	await invite.setContent(await invitation(host));
	await invite.getByRole("button").click();
	assert.deepEqual(destinations, []);
	await invite.getByRole("checkbox").check();
	await invite.getByRole("button").click();
	assert.equal(destinations.length, 1);
	assert.equal(new URL(destinations[0]).origin, host);
	assert.equal(new URL(destinations[0]).search, "");
	await invite.close();
	console.log("Passed pre-visit choice and destination checks");
	for (const folder of ["deploybase", "mirror"]) {
		for (const width of [375, 1280]) {
			const page = await browser.newPage({ viewport: { width, height: 900 } });
			const requests: string[] = [];
			const errors: string[] = [];
			page.on("pageerror", (error) => errors.push(error.message));
			await page.route("**/*", (route) => {
				const url = route.request().url();
				requests.push(url);
				if (url === `${base}.html` || url === `${base}/browser.js`) {
					return route.fulfill({
						path: join(fixtures, folder, new URL(url).pathname),
					});
				}
				return route.abort();
			});
			await page.addInitScript({
				content: `
window.registrations = 0;
Object.defineProperty(document, "modelContext", {
  value: {
    registerTool(t) {
      window.registrations++;
      window.runAudit = t.execute;
      return new Promise(resolve => { window.completeRegistration = resolve; });
    }
  }
});
`,
			});
			const allow = page.locator("#allow-tool");
			const decline = page.locator("#decline-tool");
			const invoke = () =>
				page.evaluate(`window.runAudit(${JSON.stringify(scenarios[0].input)})`);
			await page.goto(`${base}.html#browser`);
			assert.ok(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= innerWidth
				)
			);
			if (folder === "mirror") {
				assert.ok(await page.locator("#hosting").isVisible());
				assert.equal(
					await page.locator("#hosting a[href^='mailto:']").count(),
					1
				);
			}
			await allow.dispatchEvent("click");
			await decline.click();
			await page.locator("#run-example").click();
			assert.deepEqual(
				JSON.parse(await page.locator("#example-result").innerText()),
				scenarios[0].expected
			);
			assert.equal(await page.evaluate("window.registrations"), 0);
			await allow.click();
			await assert.rejects(invoke(), disabled);
			await decline.click();
			await page.evaluate("window.completeRegistration()");
			await assert.rejects(invoke(), disabled);
			await allow.click();
			assert.deepEqual(await invoke(), scenarios[0].expected);
			await decline.click();
			await assert.rejects(invoke(), disabled);
			await allow.click();
			assert.equal(await page.evaluate("window.registrations"), 1);
			await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
			await assert.rejects(invoke(), disabled);
			assert.equal(
				await page.evaluate(
					() =>
						localStorage.length + sessionStorage.length + document.cookie.length
				),
				0
			);
			assert.deepEqual(requests, [`${base}.html`, `${base}/browser.js`]);
			await page.reload();
			assert.equal(await page.evaluate("window.registrations"), 0);
			await allow.click();
			await page.evaluate("window.completeRegistration()");
			assert.deepEqual(await invoke(), scenarios[0].expected);
			assert.deepEqual(errors, []);
			await page.close();
			console.log(
				`Passed browser choice, withdrawal, reload and cancellation at ${width}px on ${folder}`
			);
		}
	}
} finally {
	await browser.close();
}
