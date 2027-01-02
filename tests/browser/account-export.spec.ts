import { expect, test } from "@playwright/test";
import {
	applyTierStorageState,
	devTierCredentialsAvailable,
	ensureStorageStateForTier,
	getCredentialsForTier,
} from "./fixtures/tiered-auth";

const forbiddenField =
	/"(password|token|rawPayload|payload|accessToken|refreshToken)"\s*:/i;
const tiers = ["free", "pro", "enterprise", "canceled", "inactive"] as const;
test.describe("account privacy exports", () => {
	test.skip(!devTierCredentialsAvailable(), "Requires synthetic dev fixtures.");
	for (const tier of tiers) {
		test(`private export for ${tier}`, async ({ browser, baseURL }) => {
			const state = await ensureStorageStateForTier({
				baseURL: baseURL ?? "http://127.0.0.1:3101",
				tier,
			});
			if (!state) {
				throw new Error("Missing test session");
			}
			const context = await browser.newContext({
				storageState: state,
				baseURL,
			});
			try {
				const page = await context.newPage();
				await page.goto("/settings");
				const control = page.getByRole("button", {
					name: "Export Account Data",
				});
				await expect(control).toBeVisible();
				const [download, response] = await Promise.all([
					page.waitForEvent("download"),
					page.waitForResponse(async (r) => {
						if (r.request().resourceType() !== "fetch" || r.status() !== 200) {
							return false;
						}
						return (await r.text()).includes("exportVersion");
					}),
					control.click(),
				]);
				expect(response.headers()["cache-control"]).toBe("private, no-store");
				expect(download.suggestedFilename()).toContain(
					"shipping-api-dojo-account-export-"
				);
				const body = await response.text();
				const me = getCredentialsForTier(tier);
				if (!me) {
					throw new Error("Missing synthetic identity");
				}
				expect(body.includes(me.email)).toBe(true);
				expect(body).toContain("practiceSummary");
				expect(body.includes(me.password)).toBe(false);
				expect(forbiddenField.test(body)).toBe(false);
				for (const other of tiers) {
					const record = getCredentialsForTier(other);
					if (tier !== other && record) {
						expect(body.includes(record.email)).toBe(false);
					}
				}
				const href = await page
					.getByText("Email a deletion request", { exact: true })
					.first()
					.getAttribute("href");
				expect(href?.startsWith("mailto:info@balllightning.cloud")).toBe(true);
			} finally {
				await context.close();
			}
		});
	}

	test("a failed download leaves no account link or blob URL behind", async ({
		browser,
		baseURL,
	}) => {
		const storageState = await ensureStorageStateForTier({
			baseURL: baseURL ?? "http://127.0.0.1:3101",
			tier: "free",
		});
		if (!storageState) {
			throw new Error("Missing synthetic session");
		}
		const context = await browser.newContext({ storageState, baseURL });

		try {
			const tab = await context.newPage();
			await tab.goto("/settings");
			const control = tab.getByRole("button", { name: "Export Account Data" });
			await expect(control).toBeVisible();
			await tab.evaluate(() => {
				const revoke = URL.revokeObjectURL.bind(URL);
				URL.revokeObjectURL = (url) => {
					revoke(url);
					document.body.dataset.revoked = String(
						url ===
							document.querySelector<HTMLAnchorElement>("a[download]")?.href
					);
				};
				HTMLAnchorElement.prototype.click = () => {
					throw new Error("Synthetic download failure");
				};
			});
			await control.click();
			await expect(
				tab.getByText("Could not export account data.", { exact: false })
			).toBeVisible();
			await expect(tab.locator("body")).toHaveAttribute("data-revoked", "true");
			await expect(
				tab.locator('a[download^="shipping-api-dojo-account-export-"]')
			).toHaveCount(0);
			await expect(control).toBeEnabled();
		} finally {
			await context.close();
		}
	});

	for (const reason of ["expired", "account switch", "pagehide"] as const) {
		test(`drops a delayed export on ${reason}`, async ({
			browser,
			baseURL,
		}) => {
			const storageState = await ensureStorageStateForTier({
				baseURL: baseURL ?? "http://127.0.0.1:3101",
				tier: "free",
			});
			if (!storageState) {
				throw new Error("Missing synthetic session");
			}
			const context = await browser.newContext({ storageState, baseURL });
			try {
				const page = await context.newPage();
				await page.goto("/settings");
				const control = page.getByRole("button", {
					name: "Export Account Data",
				});
				await expect(control).toBeVisible();
				await page.evaluate(() => {
					URL.createObjectURL = () => {
						document.body.dataset.unexpectedBlob = "true";
						throw new Error("Unexpected blob");
					};
				});
				if (reason === "account switch") {
					await ensureStorageStateForTier({
						baseURL: baseURL ?? "http://127.0.0.1:3101",
						tier: "pro",
					});
				}
				let intercepted = false;
				await page.route("**/_serverFn/**", async (route) => {
					const response = await route.fetch();
					const exporting = (await response.text()).includes("exportVersion");
					if (exporting) {
						if (reason !== "pagehide") {
							await context.clearCookies();
							if (reason === "account switch") {
								expect(await applyTierStorageState(context, "pro")).toBe(true);
							}
						} else {
							await page.evaluate(() =>
								window.dispatchEvent(new Event("pagehide"))
							);
						}
					}
					await route.fulfill({ response });
					if (exporting) {
						intercepted = true;
					}
				});
				await control.click();
				await expect.poll(() => intercepted).toBe(true);
				if (reason !== "pagehide") {
					await expect(
						page.getByText("Session changed or expired.", { exact: false })
					).toBeVisible();
				} else {
					await expect(control).toBeEnabled();
				}
				await expect(page.locator("body")).not.toHaveAttribute(
					"data-unexpected-blob",
					"true"
				);
			} finally {
				await context.close();
			}
		});
	}
});
