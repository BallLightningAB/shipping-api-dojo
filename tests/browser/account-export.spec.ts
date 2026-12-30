import { expect, test } from "@playwright/test";
import {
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
});
