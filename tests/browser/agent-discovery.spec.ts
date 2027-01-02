import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";
import scenarios from "../../tools/tracking-replay/site/agents/tracking-replay/scenarios.json" with {
	type: "json",
};

const guide = "/agents/tracking-replay.html";
const scenario = scenarios[0];

test("agents can find a static guide and verify skill bytes with JavaScript disabled", async ({
	browser,
	baseURL,
	request,
}) => {
	const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
	await page.goto("/");
	const link = page.getByRole("link", {
		name: "Audit tracking webhooks",
		exact: true,
	});
	const preferred = `https://replay.apidojo.app${guide}`;
	await expect(link).toHaveAttribute("href", preferred);
	await expect(link).toHaveAttribute("referrerpolicy", "no-referrer");
	// Exercise the backwards-compatible guide locally without leaving the test origin.
	await page.goto(guide);
	await expect(page.locator("#examples")).toBeVisible();
	await expect(page.locator("#cli")).toBeVisible();
	const metadata = JSON.parse(
		await page.locator('script[type="application/ld+json"]').innerText()
	);
	expect(metadata["@type"]).toBe("SoftwareSourceCode");
	expect(metadata.url).toBe(preferred);
	expect(metadata.url).toBe(
		await page.locator('link[rel="canonical"]').getAttribute("href")
	);
	const index = await request.get("/.well-known/agent-skills/index.json");
	expect(index.ok()).toBe(true);
	const [skill] = (await index.json()).skills;
	expect(skill.url).toBe("/agents/tracking-replay/SKILL.md");
	const response = await request.get(skill.url);
	expect(skill.digest).toBe(
		`sha256:${createHash("sha256")
			.update(await response.body())
			.digest("hex")}`
	);
	expect(await response.text()).toContain(`description: ${skill.description}`);
	await page.close();
});

interface RegisteredTool {
	annotations: { readOnlyHint: boolean };
	execute: (input: object) => object;
	name: string;
}
declare global {
	interface Window {
		replayTool: RegisteredTool;
	}
}

for (const host of ["document", "navigator"]) {
	test(`WebMCP on ${host} repeats offline with no outbound requests or stored batches`, async ({
		page,
		context,
	}) => {
		// Capture the registration through a test host, including on Chromium without WebMCP.
		await page.addInitScript((target) => {
			const registerTool = (tool: RegisteredTool) => {
				window.replayTool = tool;
			};
			Object.defineProperty(document, "modelContext", {
				value: target === "document" ? { registerTool } : undefined,
			});
			Object.defineProperty(navigator, "modelContext", {
				value: target === "navigator" ? { registerTool } : undefined,
			});
		}, host);
		await page.goto(guide);
		const allow = page.locator("#allow-tool");
		const decline = page.locator("#decline-tool");
		const status = page.locator("#browser-status");
		const registered = () => page.evaluate(() => Boolean(window.replayTool));
		await expect(status).toContainText("access is off");
		expect(await registered()).toBe(false);
		const calls: string[] = [];
		page.on("request", (r) => calls.push(r.url()));
		const checkStorage = async () => {
			expect(await context.storageState({ indexedDB: true })).toEqual({
				cookies: [],
				origins: [],
			});
			expect(
				await page.evaluate(async () => ({
					session: sessionStorage.length,
					caches: await caches.keys(),
					workers: (await navigator.serviceWorker.getRegistrations()).length,
				}))
			).toEqual({ session: 0, caches: [], workers: 0 });
		};
		await checkStorage();
		await context.setOffline(true);
		await allow.dispatchEvent("click");
		await decline.click();
		expect(await registered()).toBe(false);
		await allow.click();
		await expect(status).toContainText("access is on");
		const responses = await page.evaluate(
			async (inputs) => {
				const tool = window.replayTool;
				const reports: object[] = [];
				for (const input of inputs) {
					reports.push(await tool.execute(input));
				}
				return {
					name: tool.name,
					readOnly: tool.annotations.readOnlyHint,
					reports,
				};
			},
			[
				...scenarios.map((s) => s.input),
				{ ...scenario.input, token: "never-echo" },
				{
					...scenario.input,
					events: Array.from({ length: 101 }, () => scenario.input.events[0]),
				},
				scenario.input,
			]
		);
		expect(responses.name).toBe("audit_tracking_replay");
		expect(responses.readOnly).toBe(true);
		expect(responses.reports).toEqual([
			...scenarios.map((s) => s.expected),
			{ error: "invalid_input" },
			{ error: "invalid_input" },
			scenario.expected,
		]);
		await decline.click();
		await expect(status).toContainText("access is off");
		await expect(
			page.evaluate((input) => window.replayTool.execute(input), scenario.input)
		).rejects.toThrow("Browser access is off");
		await checkStorage();
		expect(calls).toEqual([]);
		await context.setOffline(false);
		await page.reload();
		await expect(page.locator("#example-result")).toBeHidden();
		await expect(status).toContainText("access is off");
		expect(await registered()).toBe(false);
		await allow.click();
		expect(
			await page.evaluate(
				(input) => window.replayTool.execute(input),
				scenario.input
			)
		).toEqual(scenario.expected);
	});
}

test("an embedded guide cannot offer browser access", async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(document, "modelContext", {
			value: {
				registerTool: (tool: RegisteredTool) => {
					window.replayTool = tool;
				},
			},
		});
	});
	await page.goto(guide);
	await expect(page.locator("#allow-tool")).toBeVisible();
	await page.route("**/frame-test", (route) =>
		route.fulfill({
			contentType: "text/html",
			body: `<iframe src="${guide}" title="Embedded guide"></iframe>`,
		})
	);
	await page.goto("/frame-test");
	const frame = page.frameLocator("iframe");
	await expect(frame.locator("#browser-status")).toBeVisible();
	await expect(frame.locator("#allow-tool")).toBeHidden();
	expect(
		await frame.locator("body").evaluate(() => Boolean(window.replayTool))
	).toBe(false);
});

test("synthetic example works without WebMCP or network access", async ({
	page,
	context,
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(document, "modelContext", { value: undefined });
		Object.defineProperty(navigator, "modelContext", { value: undefined });
	});
	await page.setViewportSize({ width: 375, height: 812 });
	await page.goto(guide);
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth
		)
	).toBe(true);
	await context.setOffline(true);
	for (const [id, index] of [
		["run-example", 0],
		["run-late", 1],
		["run-conflict", 2],
		["run-example", 0],
	] as const) {
		await page.locator(`#${id}`).click();
		const value = await page.locator("#example-result").innerText();
		expect(JSON.parse(value)).toEqual(scenarios[index].expected);
	}
});
