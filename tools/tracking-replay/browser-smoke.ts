import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { localServer } from "./server.ts";

const server = localServer().listen(0, "127.0.0.1");
await once(server, "listening");
const addr = server.address();
assert(addr && typeof addr !== "string");
const origin = `http://127.0.0.1:${addr.port}`;
const browser = await chromium.launch({ channel: "chromium" });
try {
	for (const width of [1280, 375]) {
		const page = await browser.newPage({ viewport: { width, height: 900 } });
		const failures: string[] = [];
		page.on("pageerror", (e) => failures.push(e.message));
		page.on("response", (r) => {
			if (!r.ok()) {
				failures.push(r.url());
			}
		});
		page.on("request", (r) => {
			if (!r.url().startsWith(`${origin}/`) || r.method() !== "GET") {
				failures.push(r.url());
			}
		});
		await page.goto(origin);
		const output = page.locator("#report");
		assert.deepEqual(failures, []);
		console.log(await page.locator("#decision").textContent());
		assert.deepEqual(
			JSON.parse(await output.innerHTML()),
			JSON.parse(await readFile("dist/report.json", "utf8"))
		);
		assert.equal(await page.locator("html").getAttribute("lang"), "en");
		assert.equal(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= innerWidth
			),
			true
		);
		if (process.env.SCREENSHOT_DIR) {
			await page.screenshot({
				path: `${process.env.SCREENSHOT_DIR}/replay-${width}.png`,
				fullPage: true,
			});
		}
		for (const [name, decision] of [
			["Newer scan", "refresh"],
			["Conflicting ID", "review"],
			["Late duplicate", "preserve"],
		]) {
			await page.getByRole("button", { name }).click();
			assert.equal(JSON.parse(await output.innerHTML()).decision, decision);
		}
		await page.locator("textarea").fill("bad input");
		assert.equal(await output.textContent(), "");
		await page.locator("#run").click();
		assert.equal(
			await page.locator("#decision").textContent(),
			"Check your input"
		);
		for (const href of await page
			.locator("a")
			.evaluateAll((nodes) =>
				nodes.map(
					(node) =>
						new URL(node.getAttribute("href") ?? "", document.baseURI).href
				)
			)) {
			assert.equal((await page.request.get(href)).ok(), true);
		}
		assert.deepEqual(failures, []);
		console.log("passed", width);
		await page.close();
	}
} finally {
	await browser.close();
	server.close();
}
