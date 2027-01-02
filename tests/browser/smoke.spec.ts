import { expect, test } from "@playwright/test";

const HOME_HEADING = /shipping api dojo/i;
const PRIVACY_POLICY = /privacy policy/i;
const COOKIE_AND_STORAGE = /cookie & storage/i;
const COOKIE_AND_STORAGE_DISCLOSURE = /cookie & storage disclosure/i;
const CONSENT_HEADING = /when we would ask for consent/i;
const START_REST_TRACK = /start rest track/i;
const START_SOAP_TRACK = /start soap track/i;
const INCIDENT_ARENA = /incident arena/i;
const PLANS = /^plans$/i;
const PLANS_FOR_SHIPPING_API_TRAINING = /plans for shipping api training/i;
const FREE = /^free$/i;
const INTERNAL_PRO_MONTHLY_PRODUCT_ID = /prod_3jDZfwYMV4z7s0yyzLMGtp/i;
const INTERNAL_PRO_ANNUAL_PRODUCT_ID = /prod_2UKovfLiNB4uUAdlQrN2TD/i;
const REST_LESSONS = /rest lessons/i;
const PRIVACY = /^privacy$/i;
const SIGN_IN = /sign in/i;
const SETTINGS = /settings/i;
const ENTITLEMENT_STATUS = /entitlement status/i;
const CURRENT_ENTITLEMENT_STATE = /current entitlement state/i;
const ACCOUNT_ACCESS = /account access/i;
const ACCOUNT_DATA_RIGHTS = /account data rights/i;
const ACCESS_AND_EXPORT = /access and export/i;
const DELETION_REQUESTS = /deletion requests/i;
const SUPPORT_CONTACT = /support contact/i;
const RETENTION_SUMMARY = /retention summary/i;
const WIKI_QUICK_REFERENCE = /wiki quick-reference/i;
const REST_TRACK = /rest track/i;
const HTTP_SEMANTICS_IDEMPOTENCY_AND_RETRIES =
	/http semantics: safe, idempotent & retries/i;
const IDEMPOTENCY_KEYS = /idempotency keys & deduplication patterns/i;
const OBSERVABILITY_RUNBOOKS =
	/observability, health checks & incident runbooks/i;
const SOAP_TRACK = /soap track/i;
const ENVELOPE_NAMESPACES = /envelope & namespaces/i;
const VERSION_DRIFT_WSDL_MONITORING =
	/version drift, wsdl monitoring, and regeneration/i;
const CROSS_TRACK_HUB = /cross-track hub/i;
const CARRIER_CAPABILITY_MATRIX = /carrier capability matrix/i;
const SANDBOX_VS_PRODUCTION_BEHAVIOR = /sandbox vs production behavior/i;
const PRACTICE_DRILLS = /practice drills/i;
const MARK_LESSON_COMPLETE = /mark lesson complete/i;
const CHALLENGE_ACCESS = /check challenge access/i;
const CHECK_ANSWER = /check answer/i;
const ACCEPT_COOKIES =
	/accept cookies|accept all|allow analytics|manage cookies/i;
const TRACKING_WEBHOOK_TIMED_OUT_ONCE = /tracking webhook timed out once/i;
const DUPLICATE_WEBHOOK_REPLAY = /duplicate webhook replay/i;
const SOAP_HEADER_AUTH_MISMATCH = /soap header\/auth mismatch/i;
const SANDBOX_WORKS_BUT_PRODUCTION_REJECTS =
	/sandbox works but production rejects the request/i;
const ADVANCED_SCENARIO_ACCESS = /advanced scenario access/i;
const BACK_TO_SCENARIOS = /back to scenarios/i;
const SCHEMA_VALIDATION = /schema validation/i;
const SOURCES_HEADING = /^Sources$/;
const W3C_XML_SCHEMA_PRIMER = /w3c xml schema primer/i;
const DIRECTORY_HEADING = /directory/i;
const SPECIFICATIONS_AND_STANDARDS = /specifications & standards/i;
const WS_SECURITY = /ws-security soap message security 1\.1\.1/i;
const XMLUNIT = /xmlunit/i;

test("home page exposes the main learning surfaces", async ({ page }) => {
	await page.goto("/");
	await expect(page.locator("html")).toHaveAttribute("lang", "en");

	await expect(
		page.getByRole("heading", { level: 1, name: HOME_HEADING })
	).toBeVisible();
	await expect(
		page.getByRole("link", { name: START_REST_TRACK })
	).toBeVisible();
	await expect(
		page.getByRole("link", { name: START_SOAP_TRACK })
	).toBeVisible();
	await expect(
		page.locator("main").getByRole("link", { name: CROSS_TRACK_HUB }).first()
	).toBeVisible();
	await expect(
		page.locator("main").getByRole("link", { name: INCIDENT_ARENA }).first()
	).toBeVisible();
	await expect(
		page.locator("main").getByRole("link", { name: WIKI_QUICK_REFERENCE })
	).toBeVisible();
	await expect(
		page.locator("header").getByRole("link", { name: PLANS })
	).toBeVisible();
	await expect(
		page.locator("header").getByRole("link", { name: SIGN_IN })
	).toBeVisible();
	await expect(
		page.locator("footer").getByRole("link", { name: PRIVACY_POLICY })
	).toBeVisible();
	await expect(
		page.locator("footer").getByRole("link", { name: PLANS })
	).toBeVisible();
	await expect(
		page.locator("footer").getByRole("link", { name: COOKIE_AND_STORAGE })
	).toBeVisible();
});

test("public plans page directs agents to the free tool without a checkout", async ({
	page,
}) => {
	await page.goto("/plans");

	await expect(
		page.getByRole("heading", {
			level: 1,
			name: PLANS_FOR_SHIPPING_API_TRAINING,
		})
	).toBeVisible();
	await expect(page.getByRole("heading", { name: FREE })).toBeVisible();
	await expect(
		page.getByText("New paid subscriptions are paused.", { exact: false })
	).toBeVisible();
	await expect(page.locator('a[href*="creem.io"]')).toHaveCount(0);
	await expect(
		page.locator(
			'main a[href="https://replay.apidojo.app/agents/tracking-replay.html"]'
		)
	).toBeVisible();
	expect(await page.content()).not.toContain("creem.io");
	await expect(page.getByText(INTERNAL_PRO_MONTHLY_PRODUCT_ID)).toHaveCount(0);
	await expect(page.getByText(INTERNAL_PRO_ANNUAL_PRODUCT_ID)).toHaveCount(0);

	await expect(
		page.locator("main").getByRole("link", { name: REST_LESSONS })
	).toBeVisible();
	await expect(
		page.locator("main").getByRole("link", { name: PRIVACY })
	).toBeVisible();
});

test("public legal disclosure routes are reachable from the footer", async ({
	page,
}) => {
	await page.goto("/");

	await page
		.locator("footer")
		.getByRole("link", { name: PRIVACY_POLICY })
		.click();
	await expect(
		page.getByRole("heading", { level: 1, name: PRIVACY_POLICY })
	).toBeVisible();

	await page.goto("/cookies");
	await expect(
		page.getByRole("heading", {
			level: 1,
			name: COOKIE_AND_STORAGE_DISCLOSURE,
		})
	).toBeVisible();
	await expect(page.getByText(CONSENT_HEADING)).toBeVisible();
});

test("settings exposes the privacy and account-rights surfaces", async ({
	page,
}) => {
	await page.goto("/settings");

	await expect(
		page.getByRole("heading", { level: 1, name: SETTINGS })
	).toBeVisible();
	await expect(page.getByText(ACCOUNT_ACCESS)).toBeVisible();
	await expect(page.getByText(ENTITLEMENT_STATUS)).toBeVisible();
	await expect(page.getByText(CURRENT_ENTITLEMENT_STATE)).toBeVisible();
	await expect(page.getByText(ACCOUNT_DATA_RIGHTS)).toBeVisible();
	await expect(page.getByText(ACCESS_AND_EXPORT)).toBeVisible();
	await expect(page.getByText(DELETION_REQUESTS)).toBeVisible();
	await expect(page.getByText(SUPPORT_CONTACT)).toBeVisible();
	await expect(page.getByText(RETENTION_SUMMARY)).toBeVisible();
});

test("passive visits use local fonts and leave no progress or session", async ({
	page,
	baseURL,
}) => {
	const external = new Set<string>();
	page.on("request", (request) => {
		const url = new URL(request.url());
		if (url.protocol.startsWith("http") && url.origin !== baseURL) {
			external.add(url.origin);
		}
	});
	for (const path of [
		"/",
		"/privacy",
		"/cookies",
		"/plans",
		"/agents/tracking-replay.html",
	]) {
		await page.goto(path);
		// Wait past the 300 ms progress debounce, including a Vite reload.
		await new Promise((resolve) => setTimeout(resolve, 750));
		await page.waitForLoadState("load");
		await page.evaluate(() => document.fonts.ready.then(() => undefined));
		expect(
			await page.evaluate(() => [
				...Object.keys(localStorage),
				...Object.keys(sessionStorage),
			])
		).toEqual([]);
		expect(await page.context().cookies()).toEqual([]);
	}
	expect([...external]).toEqual([]);
});

test("anonymous browser behavior matches the current disclosure baseline", async ({
	page,
}) => {
	await page.goto(
		"/lesson/cross-track-2-carrier-capability-matrix-integration-architecture"
	);

	await expect(
		page.getByRole("button", { name: MARK_LESSON_COMPLETE })
	).toBeVisible();
	await expect(page.getByRole("button", { name: ACCEPT_COOKIES })).toHaveCount(
		0
	);

	await page.getByRole("button", { name: MARK_LESSON_COMPLETE }).click();

	await expect
		.poll(() =>
			page.evaluate(() =>
				window.localStorage.getItem("shipping-api-dojo-progress")
			)
		)
		.not.toBeNull();

	const localStorageKeys = await page.evaluate(() =>
		Object.keys(window.localStorage).sort()
	);
	expect(localStorageKeys).toContain("shipping-api-dojo-progress");
	expect(localStorageKeys).not.toContain("api-trainer-progress");

	const cookieNames = (await page.context().cookies()).map(
		(cookie) => cookie.name
	);
	expect(cookieNames).not.toContain("better-auth.session_token");
	expect(cookieNames).not.toContain("_ga");
	expect(cookieNames).not.toContain("_gid");
	expect(cookieNames).not.toContain("_fbp");
	expect(cookieNames).not.toContain("_hjSessionUser");
	const settings = await page.context().newPage();
	await settings.goto("/settings");
	settings.once("dialog", (dialog) => dialog.accept());
	await settings.getByRole("button", { name: "Reset All Progress" }).click();
	await expect(settings.getByText("Progress reset.")).toBeVisible();
	await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 750)));
	expect(
		await page.evaluate(() =>
			localStorage.getItem("shipping-api-dojo-progress")
		)
	).toBeNull();
	await settings.close();
});

test("rest track hub renders the migrated wave 2 lesson set", async ({
	page,
}) => {
	await page.goto("/learn/rest");

	await expect(
		page.getByRole("heading", { level: 1, name: REST_TRACK })
	).toBeVisible();
	await expect(
		page.getByRole("link", { name: IDEMPOTENCY_KEYS })
	).toBeVisible();
	await expect(
		page.getByRole("link", {
			name: OBSERVABILITY_RUNBOOKS,
		})
	).toBeVisible();
});

test("soap hub renders the expanded wave 3 lesson set", async ({ page }) => {
	await page.goto("/learn/soap");

	await expect(
		page.getByRole("heading", { level: 1, name: SOAP_TRACK })
	).toBeVisible();
	await expect(
		page.getByRole("link", {
			name: ENVELOPE_NAMESPACES,
		})
	).toBeVisible();
	await expect(
		page.getByRole("link", {
			name: VERSION_DRIFT_WSDL_MONITORING,
		})
	).toBeVisible();
});

test("cross-track hub renders the final wave 4 lesson set", async ({
	page,
}) => {
	await page.goto("/learn/cross-track");

	await expect(
		page.getByRole("heading", { level: 1, name: CROSS_TRACK_HUB })
	).toBeVisible();
	await expect(
		page.getByRole("link", { name: SANDBOX_VS_PRODUCTION_BEHAVIOR })
	).toBeVisible();
});

test("wave 4 cross-track lesson route keeps drills visible and gates premium rerolls for free tier", async ({
	page,
}) => {
	await page.goto(
		"/lesson/cross-track-2-carrier-capability-matrix-integration-architecture"
	);

	await expect(
		page.getByRole("heading", {
			level: 1,
			name: CARRIER_CAPABILITY_MATRIX,
		})
	).toBeVisible();
	await expect(
		page.getByRole("heading", { name: PRACTICE_DRILLS })
	).toBeVisible();
	await expect(
		page.getByRole("link", { name: CHALLENGE_ACCESS })
	).toBeVisible();
	await expect(
		page.getByRole("link", { name: CHALLENGE_ACCESS })
	).toHaveAttribute("href", "/plans");
	await expect(
		page.getByRole("button", { name: CHECK_ANSWER }).first()
	).toBeDisabled();
	await expect(
		page.getByRole("button", { name: MARK_LESSON_COMPLETE })
	).toBeVisible();
});

test("arena lists migrated scenario cards and opens a wave 2 incident", async ({
	page,
}) => {
	await page.goto("/arena");

	await expect(
		page.getByRole("heading", { level: 1, name: INCIDENT_ARENA })
	).toBeVisible();

	await expect(
		page.getByRole("button", { name: DUPLICATE_WEBHOOK_REPLAY })
	).toBeVisible();
	await expect(
		page.getByRole("button", { name: SOAP_HEADER_AUTH_MISMATCH })
	).toBeVisible();
	await expect(
		page.getByText(SANDBOX_WORKS_BUT_PRODUCTION_REJECTS)
	).toBeVisible();
	await expect(
		page.getByRole("link", { name: ADVANCED_SCENARIO_ACCESS }).first()
	).toBeVisible();
	await expect(
		page.getByRole("link", { name: ADVANCED_SCENARIO_ACCESS }).first()
	).toHaveAttribute("href", "/plans");

	await page.goto("/arena?scenario=duplicate-webhook-replay");
	await expect(page.getByText(TRACKING_WEBHOOK_TIMED_OUT_ONCE)).toBeVisible();
	await expect(
		page.getByRole("button", { name: BACK_TO_SCENARIOS })
	).toBeVisible();
});

test("legacy seed params are stripped from practice URLs and markup", async ({
	page,
}) => {
	await page.goto(
		"/lesson/rest-1-http-semantics?seed=2147483646&exclude=rest-timeout-recovery%3Aknown"
	);
	await expect(
		page.getByRole("heading", { name: HTTP_SEMANTICS_IDEMPOTENCY_AND_RETRIES })
	).toBeVisible();
	await expect.poll(() => page.url()).not.toContain("seed=2147483646");
	await expect.poll(() => page.url()).not.toContain("exclude=");
	expect(await page.content()).not.toContain("2147483646");

	await page.goto(
		"/arena?scenario=duplicate-webhook-replay&runSeed=2147483645&seed=2147483644"
	);
	await expect(page.getByText(TRACKING_WEBHOOK_TIMED_OUT_ONCE)).toBeVisible();
	await expect.poll(() => page.url()).not.toContain("runSeed=2147483645");
	await expect.poll(() => page.url()).not.toContain("seed=2147483644");
	expect(await page.content()).not.toContain("2147483645");
	expect(await page.content()).not.toContain("2147483644");
});

test("wave 3 wiki support content renders", async ({ page }) => {
	await page.goto("/wiki/schema-validation");

	await expect(
		page.getByRole("heading", { level: 1, name: SCHEMA_VALIDATION })
	).toBeVisible();
	await expect(
		page.getByRole("heading", { level: 3, name: SOURCES_HEADING })
	).toBeVisible();
	await expect(
		page.getByRole("link", { name: W3C_XML_SCHEMA_PRIMER })
	).toBeVisible();
});

test("directory includes the SOAP operational references", async ({ page }) => {
	await page.goto("/directory");

	await expect(
		page.getByRole("heading", { level: 1, name: DIRECTORY_HEADING })
	).toBeVisible();
	await expect(
		page.getByRole("heading", { name: SPECIFICATIONS_AND_STANDARDS })
	).toBeVisible();
	await expect(page.getByRole("link", { name: WS_SECURITY })).toBeVisible();
	await expect(page.getByRole("link", { name: XMLUNIT })).toBeVisible();
});

test("webhook replay article leads agents to the local tool and reusable cases", async ({
	page,
}) => {
	await page.goto("/wiki/webhook-replay-and-ordering");
	await expect(page).toHaveTitle(
		"Webhook Replay & Ordering | Shipping API Dojo"
	);
	const replayLink = page.getByRole("link", {
		name: "free local MCP tool for tracking webhooks",
	});
	await expect(replayLink).toHaveAttribute(
		"href",
		"https://replay.apidojo.app/agents/tracking-replay.html"
	);
	await page.goto("/agents/tracking-replay.html");
	await expect(page).toHaveTitle(
		"Shipment tracking webhook audit for MCP agents | Shipping API Dojo"
	);
	for (const [path, marker] of Object.entries({
		"SKILL.md": "name: tracking-replay",
		"mcp.json": "mcpServers",
		"scenarios.json": "decision",
	})) {
		const link = page.locator(`a[href="tracking-replay/${path}"]`);
		await expect(link).toBeVisible();
		const response = await page.request.get(
			await link.evaluate((el: HTMLAnchorElement) => el.href)
		);
		expect(response.ok()).toBe(true);
		expect(await response.text()).toContain(marker);
	}
});
