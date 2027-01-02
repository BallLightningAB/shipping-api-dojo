# Tracking replay pilot | 29 December 2026

The [local auditor](../../tools/tracking-replay/README.md) runs independently from the parked course. A synthetic batch of two late receipts with the same event ID preserves the trusted delivered status and records both a late scan and duplicate. A newer contradiction requests a refresh. Conflicting facts require review. The caller verifies the snapshot and removes personal data before invoking the tool.

Verified 52 tests including command-line, scoped HTTP and MCP behavior, deterministic input permutations, and invalid input handling. Chromium validated both 375px and 1280px cases. The main application passed 161 tests and 14 public browser checks. Five tiered checks remain unverified. No production change, marketplace, billing, telemetry, real customer inputs or new accounts. Issue #40 remains open.

The local benchmark reports response sizes and loopback latency. Network, compute under sustained load, TLS, tenant isolation, billing and logging need separate hosted evaluation. Do not expose the loopback server directly or claim EU hosting based on this local experiment.

## Free agent distribution

The distribution adds a standalone JavaScript MCP server, an agent manifest under /agents/tracking-replay.json and an installation guide under /agents/tracking-replay.html. Release tests exercise the exact compiled file, its synthetic self-test, tools/list, structured output, invalid calls and schema parity. The public website serves documentation and synthetic examples only. Use the local MCP adapter or run the separate loopback HTTP server. The first release is free with no billing path. A future managed offer would require evidence of agent demand, separate hosting approval and per-use spending limits.

PR #45 shipped [v1.0.0](https://github.com/BallLightningAB/shipping-api-dojo/releases/tag/tracking-replay-v1.0.0) at `776b0b29cb0712526731506abc421b5435aa7248`. The public JavaScript SHA-256 was `5e43f4fe5f71d66863f67922586806fb997f381d96d15e23811aef4998ef730b`. The release matched production twice over a minute apart. All 70 sitemap URLs returned 200.

## Discovery and reuse | 30 December 2026

The original distribution fell back to the older handshake when a client tried server/discover. Version 1.1.0 supports both paths. Only discovery metadata carries cache hints. The [skill](../../skills/tracking-replay/SKILL.md) and [synthetic cases](../../public/agents/tracking-replay/scenarios.json) let an operator verify a first installation and repeat the same test after restarting. Each result applies to a single batch. Cross-leg conflicts need upstream review.

We compared the first ten anonymous GitHub repository results in default order for seven unbranded searches before and after the description and topic changes. The named control `shipping api dojo` ranked first both times.

| Search | 29 Dec | 30 Dec |
| --- | --- | --- |
| shipment tracking mcp | Absent | Absent |
| webhook event conflict detection | Absent | 3 |
| carrier tracking anomaly detection | Absent | 3 |
| shipping webhook mcp | Absent | 3 |
| tracking webhook replay | Absent | Absent |
| shipment tracking webhook | Absent | Absent |
| duplicate tracking events | Absent | Absent |

Three broader web queries about out-of-order scans, conflicting IDs and support ticket decisions did not surface the project. Rankings change and each successful query had just three results. Controlled agent calls across restarts confirmed the three decisions and repeatability. They cannot establish organic installs, retention or demand. Keep this query set fixed for comparisons. Exclude release checks from any download analysis and look for independent integrations before funding a hosted service.

## Search and browser access | 30 December 2026

[PR #46](https://github.com/BallLightningAB/shipping-api-dojo/pull/46) shipped v1.1.0 at `c610066dda8f14e0d94541975c63a05c175aa912`. Production matched twice over a minute apart. The current guide uses the same audit rules. The release executable stays pinned.

Three unbranded web queries, a site-restricted query and the exact operation name did not surface the project in our sample. Direct HTTP requests with the Googlebot, OAI-SearchBot and ChatGPT-User names succeeded. These probes cannot verify indexing, citations or traffic from those services. The public guide now provides the answer, examples, source, limitations and a link from the homepage without requiring JavaScript.

The web build generates a standalone browser script and an [Agent Skills Discovery v0.2.0 index](https://github.com/cloudflare/agent-skills-discovery-rfc) with a digest over the served Markdown bytes. Run `pnpm build:agents` before serving public/ directly. Development, Playwright and production build commands do this automatically. A compatible browser can register one read-only tool for the lifetime of the page. Discovery in a search result does not itself run the page or install a tool. The CLI and stdio client remain available independently.

Regression checks cover the guide without JavaScript, the skill digest, a synthetic example without WebMCP, repeated calls using both browser registration interfaces, and checks for network or storage changes while offline. Do not equate controlled trials with external adoption.

## Public privacy and discovery checks | 30 December 2026

[PR #47](https://github.com/BallLightningAB/shipping-api-dojo/pull/47) landed at `17353f210676fc4f1134cd01bb80eac860cf6c98`. A controlled ChatGPT browser session could use the tool five times including after a reload when supplied the URL. This establishes usability only. Repeat the unbranded search sample separately. The public sitemap advertises the canonical guide. Search Console submission and Google indexing require separate evidence.

Use the recurring instruction on the guide with the three synthetic cases. The page never needs live tracking data. No package or rule version change. Compare the deployed sitemap, guide, license notices and generated assets with the build. Check a fresh browser for external requests, cookies and storage on the home, plans, disclosure and agent pages. Verify the deployment region separately from the project default.

Neon reports Frankfurt. Vercel Hobby was serving functions from Washington before this change. Frankfurt execution does not regionalize edge requests, logs or subprocessors. The [Hobby terms](https://vercel.com/legal/terms) restrict use and the [DPA](https://vercel.com/legal/dpa) covers Pro and Enterprise. Treat company hosting eligibility and processor coverage as unresolved even with checkout links removed. No subscription or provider state is changed by hiding the public links.

Before claiming compliance, verify the business service address, privacy mailbox and Swedish provider disclosures. Document lawful bases, interests, processor roles and agreements, transfers and safeguards, deletion and backup schedules, rights handling, cookie necessity and incident response. Test export and deletion with a consenting test account. Assess consumer and accessibility requirements before commercial activation. Keep #40 open. Do not enable client diagnostics, paid usage or new processors on this evidence alone.

Local verification used the repository seed guard with email suppressed and an isolated in-memory PostgreSQL database (PGlite). All 25 Chromium checks passed including five signed-in fixtures. The fresh browser check detected the router saving scroll positions on page exit, so the app now leaves scroll handling to the browser. The app passed 161 unit tests and the replay package passed 53 checks. No production credentials or real shipment inputs were needed.

## Search Console ownership | 30 December 2026

[PR #48](https://github.com/BallLightningAB/shipping-api-dojo/pull/48) landed at `1e37bb8583dfabc9efb4d817d13f00a0a2d84b72`. Production deployment `dpl_9GnmGZsoBxMgC69jR3YvuUYaREtc` confirmed Frankfurt execution. After rollout, two checks over a minute apart matched 16 files, exercised four offline agent calls per pass and found no third-party requests, cookies or web storage across five public pages. All 70 sitemap URLs returned HTTP 200 with matching canonical links. GitHub reported zero open Dependabot, code scanning and secret scanning alerts.

The company signed into Search Console and selected the URL-prefix property for https://shipping.apidojo.app/. Serve Google's original HTML verification file at the root and retain it across releases and hosting migrations. Verify the served bytes before confirming ownership. Submit sitemap.xml and inspect the canonical guide separately. Recording a request does not establish inclusion, ranking, impressions or independent agent use.

## Private account exports | 30 December 2026

[Issue #50](https://github.com/BallLightningAB/shipping-api-dojo/issues/50) tracks privacy and the independent agent site. [PR #49](https://github.com/BallLightningAB/shipping-api-dojo/pull/49) landed at `27b8cea46dd81a5a2adba760343af1cb429fa73e`. The production HTML file verified the HTTPS URL-prefix property. Google read the sitemap successfully and discovered 70 pages. The guide and homepage passed live inspection. Both remained unindexed at the evening check and priority submissions returned errors. Retain the verification file through hosting changes.

The account export GET lacked explicit cache directives in five synthetic sessions. Set private, no-store before reading the session. Exercise each seeded tier against an isolated database and confirm only the expected account appears in the response. The email link check does not send mail or verify deletion. Issue #40 remains open.

## Independent agent site | 30 December 2026

- #51 merged as 19e4a390eaec942fb75ac007cc16cf6981978e92. Production deployment dpl_4jKTEjrHpYeSb4hziDpsjBbb5K4w served the canonical alias with Frankfurt execution. Five synthetic tiers verified private, no-store locally. All 161 app and 30 browser checks passed. Signed-out production smoke passed twice and all 70 sitemap URLs passed. No live account was accessed.
- #50 now tracks the separated tool. Its source, discovery files, license, browser build and three local examples live under tools/tracking-replay. The standalone build needs only Node 24.12.0. Its 15-file staging directory excludes the training app, search proof, accounts and provider integrations. The training build publishes 13 shared files and owns all other routes.
- 54 tool tests passed, including a clean build with no application or installed dependencies. The versioned MCP checksum is unchanged. Check #50 for the final production SHA and smoke results.
- Keep the existing hostname. No trial provisioning until company use, the processing agreement and a zero-charge ceiling are confirmed. Keep the 70 canonical routes, rights contacts and existing callbacks available. Validate host response headers, rollback and search ownership before any cutover. Issue #40 remains separate.

## Privacy and EU hosting follow-up | 30 December 2026

- #52 merged as 160abb12ff8c24f7d3a1aa9691f8903e60a9ee16. Production dpl_29cBKC5N9StYL192WqY3VeVSbuiM matched all 13 shared files and all 70 canonical routes twice. Both CodeQL analyses reported zero results.
- #50 covers new callback minimisation, fail-closed delivery verification, a synthetic erasure and rollback rehearsal, and the [rights and processor register](privacy-operations.md). Production account testing is deferred. Historical records remain unchanged.
- The provider inquiry remains unsent. No provisioning, DNS changes, new account, billing or production erasure. See #50 for the final rollout and remaining evidence.

## Self-service hosting review | 31 December 2026

- #53 merged at e9cb34b5e7342d86690778bae91e7307b23f759c. Production deployment dpl_DtEGPZbRMBSb3mdrRUxXs6cktchT passed two checks of all 70 canonical routes and 16 static files. Both CodeQL analyses reported zero results.
- #50 now records the company’s sent Statichost inquiry and [alternatives](hosting-alternatives.md). The optional deploybase preview configuration passed local verification and preserves the 14 served files. Free omits HTTP functions. Node and Netlify builds each passed the 70 canonical and 16 file checks in isolation.
- No account, contract, DNS change or migration. Keep the existing provider and #40 activation checks separate.
- The hosting build audit found four glob advisories and one js-yaml advisory on the #53 baseline. The scoped fixes passed a frozen install, direct consumer checks and both pnpm audits. Recheck Dependabot #98 and #99 after release. Local validation does not close alerts on main.

## Production release and optional Deploybase preview | 31 December 2026

- [x] [PR #54](https://github.com/BallLightningAB/shipping-api-dojo/pull/54) squash-merged b54e02b and 5ab29f8 as `dcfd57c05ab7779ca00d4d9b640380403a8e8f7b`. All six PR checks passed. Production `dpl_Eq9xUDnEXWGNSZDB6VRsQWrBH2JM` served shipping.apidojo.app with Frankfurt execution. Live checks at 14:52:19 and 14:52:39 UTC on 31 December matched 16 files and 70 canonical routes each, privacy, signed-out settings, anonymous session and mobile offline examples with simulated WebMCP. No batches stored or requests during offline use.
- [x] GitHub marked Dependabot alerts 98 and 99 **fixed** at 14:50:55 UTC. Zero open dependency, code and secret alerts. Post-merge Gitleaks and both CodeQL analyses passed with zero findings. Pre-merge validation included 167 app, 54 tool and 30 synthetic browser tests, production build and both audits. [Hosting assessment](https://github.com/BallLightningAB/shipping-api-dojo/blob/dcfd57c05ab7779ca00d4d9b640380403a8e8f7b/specs/current-changes/hosting-alternatives.md).
- The separate preview now asks testers to acknowledge hosting before visiting through an offline invitation. Per-page browser access is optional and revocable. Free staging is authorized. At that point signup, provider verification and rollback were pending. No DNS changes or authenticated production checks.
- [Draft PR #55](https://github.com/BallLightningAB/shipping-api-dojo/pull/55) isolates the Deploybase choice. Its initial CodeQL report flagged a provider substring in a static HTML assertion. The first correction closed that finding. CodeQL flagged the array membership check too, so the final test compares the complete notice and every expected destination in order. No runtime change. A third production pass at 15:00:58 UTC matched the two earlier passes.

## Private staging | 31 December 2026

- [Deploybase verification](hosting-alternatives.md#verified-private-staging--31-december-2026) covers the protected opt-in build, access cookie, custom error responses and exact restoration. Five preview deployments, zero production deployments. No repository connection, platform analytics, custom domain or billing changes.
- The anonymous team gate blocks crawlers. The production guide remains available on the current hostname. All 70 canonical URLs and 16 files passed at 20:44 UTC. No human acceptance, live export or production callback testing is implied. Keep #50 open.

## Canonical production and discovery | 1 January 2027

[PR #55](https://github.com/BallLightningAB/shipping-api-dojo/pull/55) was squash merged as [fbfb94f](https://github.com/BallLightningAB/shipping-api-dojo/commit/fbfb94f66880334afe1eb398f8418d850444fc99). Vercel deployment `dpl_J9NyutY7eYVpZ687VXX3c8teYVGb` was Ready in Frankfurt. At 11:09 and 11:13 UTC the 70 self-canonical URLs, 16 files, rights contact and signed-out checks passed. Both audits and Gitleaks passed, both main CodeQL analyses had zero results and there were no open Dependabot, code or secret alerts. All 255 local tests passed on the merge.

The [separate release](hosting-alternatives.md#public-deploybase-release--1-january-2027) remains on the verified b2b0588 archive. All 27 public HTTP checks passed again at 11:09 UTC. The verified MCP executable returned the expected three decisions and the same first decision on repeat. No new mirror upload, DNS or account changes.

Search Console reported 70 sitemap URLs and a successful live smartphone fetch of the original guide with indexing allowed. URL inspection still reported an unknown URL. The indexing request returned a submission error. Keep the mirror out of the index and check the original guide again after a crawl. No evidence yet of organic discovery or repeat demand.

The follow-up for #50 extends the mirror's permission choice to the original guide. Confirm hosted response headers and regenerated skill digest before release. Verify again against the production hostname after merge. The browser change has no effect on the published MCP executable.

### PR #56 production verification · 1 January 2027

- [x] Squash merged #56 at 15:42 UTC as [dfe2cc7](https://github.com/BallLightningAB/shipping-api-dojo/commit/dfe2cc75dfa51d498f6a3d714197d1efb6dc19e5). Vercel `dpl_B83RL1bPmqTio45mQhF8fKzjpn8d` Ready in Frankfurt. Production passed all 70 canonical routes, 16 file comparisons, security headers, skill digest, rights contact and signed-out checks at 15:42 and 15:45 UTC. No Deploybase upload. The independent archive passed all 27 public checks again at 15:45 UTC.
- [x] The live guide at 375 and 1280 pixels loaded only its HTML and script. With simulated WebMCP, access stayed off by default, after a scripted click and after refusal. Four offline examples returned the expected decisions. Fresh contexts showed no cookies, browser storage, cache entries or service workers. No human acceptance was simulated or recorded.
- [x] Both main CodeQL runs and Gitleaks passed. Both analyses returned zero results. No open Dependabot, code or secret alerts.
- [ ] Google returned no manual actions or security issues. The guide remains unknown to the index. One later indexing retry also failed at submission. Rely on discovery from the sitemap and homepage while awaiting a crawl.
- [ ] Neither Vercel integration metadata nor the production build log confirmed the active database branch. No credentials extracted. Confirm processor and backup terms, controller review, rights mailbox coverage and voluntary feedback. Keep the authenticated export check deferred.

For the original guide, use the [release check](../../tools/tracking-replay/README.md#check-the-live-guide-after-release) on the matching revision. The check makes no account requests. Its offline tests inject failures without contacting the hosting provider. Check the independent mirror against its own archived revision.

### Canonical release and registry preparation · 1 January 2027

- [x] Squash merged #57 as [493814b](https://github.com/BallLightningAB/shipping-api-dojo/commit/493814b809acf26fd5225f9e21570f01d4ef9df3). Vercel `dpl_9SuthqxwsaLCwATzQwRPkoi1rgRX` served production in Frankfurt. The 13 canonical agent assets, 70 canonical routes, 16 file comparisons, rights contact and signed-out checks passed twice at 16:04 and 16:05 UTC. The separate Deploybase archive passed all 27 checks on both passes.
- [x] Main Gitleaks passed and both CodeQL analyses reported zero results. The verified tree matches the tested PR.
- [x] Approved the public title **Shipping API Dojo · Shipment Tracking Webhook Auditor** and the name `io.github.BallLightningAB/shipment-tracking-webhook-replay`. The updated file passed the official schema and anonymous registry validator. It points to the [existing installation guide](https://shipping.apidojo.app/agents/tracking-replay.html#mcp). It provides no hosted endpoint or automatic installation.

The release uses a single manual owner dispatch on main. Verify the exact version and both unbranded searches against the registry after publication and disable the workflow. Record the outcome in [Issue #50](https://github.com/BallLightningAB/shipping-api-dojo/issues/50). Registry validation alone does not establish publication, rankings or usage.

### Registry owner verification

[PR #58](https://github.com/BallLightningAB/shipping-api-dojo/pull/58) landed as `180f5e1970b4403cdb5a4b08a123ad8be9647d31`. The [first run](https://github.com/BallLightningAB/shipping-api-dojo/actions/runs/53163778214) authenticated with GitHub. Online validation rejected the lowercased prefix before publication. Anonymous schema validation cannot check namespace ownership. The granted prefix is `io.github.BallLightningAB/`. The registry returned no existing record. Retain the approved title, suffix, release and guide, update the pinned checksum and recheck the published record after the corrected dispatch.

### Public MCP Registry entry · 1 January 2027

- [x] [Shipping API Dojo · Shipment Tracking Webhook Auditor v1.1.0](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.BallLightningAB%2Fshipment-tracking-webhook-replay/versions/1.1.0) became active and latest at 16:13:54 UTC. The final identifier is `io.github.BallLightningAB/shipment-tracking-webhook-replay`. [PR #58](https://github.com/BallLightningAB/shipping-api-dojo/pull/58) added the manual workflow. GitHub authentication succeeded, then validation rejected a lowercase owner before any publish. [PR #59](https://github.com/BallLightningAB/shipping-api-dojo/pull/59) corrected the prefix and pinned checksum. The [successful run](https://github.com/BallLightningAB/shipping-api-dojo/actions/runs/53164226339) used GitHub OIDC. The one-time workflow was disabled after verification.
- [x] Verified name, title, version, source, description and setup URL in the public record. The listing appeared first for `shipment-tracking` (1 match), `tracking-webhook` (1 match) and `webhook-replay` (2 matches) in the initial latest-version sample. Followed a result through the manual guide to the existing GitHub executable. Verified both checksums, self-test, discovery, tools/list, preserve → refresh → review → preserve and invalid-input handling. No automatic install, hosted batch processing or change to the executable.
- [x] Main `cdd3a586cb017c6f72df0880e43a99a69d6c17ba` deployed to Frankfurt as `dpl_AHMPK3jxDdsD8mtgPSjnxzzHghge`. Both final CodeQL analyses reported zero results with no errors and Gitleaks passed. The intermediate #58 JavaScript analysis showed an error despite a green job. The corrected PR and final main both scanned cleanly. No open GitHub security alerts. At 16:14 and 16:15 UTC both passes covered 70 pages, 16 files, anonymous session and rights contact, the 13-asset canonical verifier and the independent 27-check mirror suite.
- [ ] Keep independent usage and recurring demand unconfirmed. The v1.1.0 aggregate GitHub counters included controlled verification downloads. At 16:15 UTC the executable and checksums each showed 5 and the source archive 2. Use these as a baseline only. Avoid adding visitor identifiers. Track opt-in feedback, independent reports and cross-service needs separately.

Use `node tools/tracking-replay/verify-registry.ts` to repeat the metadata and search checks without credentials, batch data or downloads. At 21:15 UTC the approved metadata still matched and the same three queries returned the listing first.

## Branded mirror preparation · 1 January 2027

Shipping #60 shipped as 98fb6c68cf756ec7fe0991e4d12f725ada03b569. Ball Lightning #71 shipped as 9c46375962db2c4b42aef69a155d6a199177092e. Two production passes covered 52 localized routes and four direct portfolio links in each language.

Deploybase Free has one site. The proposed primary replay.apidojo.app is registered with external DNS pending. Keep related replay capabilities on paths under this host. Keep shipping.apidojo.app for the account application and preserve the original setup URL and 70 canonical routes.

Use the dashboard ownership TXT and DNS-only CNAME for replay alone. Wait for TLS. Retain the previous deployment and register no additional sites. Verify the branded 17-file bundle against the exact release revision. Keep analytics off and noindex during validation. Check the primary twice with verify-mirror.ts and verify the legacy alias separately. On failure restore the assigned primary and previous deployment before detaching any new DNS. Do not publish verification tokens in project tracking.

PR #61 validation covered 168 app tests, 67 standalone tests and 31 Chromium tests including all five synthetic tiers on ephemeral PGlite. The first CodeQL run flagged a negative URL substring assertion. Check for the forbidden hostname regardless of scheme or case in every generated file. Runtime origin acceptance remains an exact allowlist.

## Branded production mirror · 2 January 2027

[replay.apidojo.app](https://replay.apidojo.app/agents/tracking-replay.html) is the primary address for the independent free auditor. [Deploybase release 726cc7d](https://app.deploybase.eu/deployments/726cc7dd-fa1f-4fc9-b24d-ff8ac5ad5e7a) serves 17 static files from [8d2a8ff](https://github.com/BallLightningAB/shipping-api-dojo/commit/8d2a8ff39faa8ae79c88332462dc2833b10e1bba). The dashboard accepted only the verified mirror directory. The locally retained ZIP of the same files has SHA-256 c7509a4b479b6732ae923ee8311cd5dc9e3ffd52ac69b20310ee9b746bc467b7.

The external Cloudflare zone gained one DNS-only CNAME and one ownership TXT. All 16 prior records stayed in place. The first HTTPS probe encountered the CDN default certificate. Waited for valid TLS and verified the old release on the new host before uploading. The new host passed all 27 checks before redirect activation. Six old URLs returned path-preserving 301s. A browser retained the examples fragment and returned preserve, refresh and review with WebMCP off. All 70 course URLs, 13 canonical assets and the MCP Registry record remained valid.

Analytics remain off. The host still processes connection metadata. Global DNS and public replicas outside the EEA remain disclosed. The mirror stays noindex with the existing shipping guide canonical. Do not infer independent adoption or full GDPR compliance. For rollback, select no primary before restoring release 699bf5f4-fc88-46ee-9af7-0cc8a3c46a31. Retain the branded DNS and certificate while any cached redirects remain.

After switching the primary, all 27 checks and six redirect checks passed at 06:53:19 and 06:55:15 UTC. The certificate validated for replay.apidojo.app.

## Search release · 2 January 2027

Shipping #61 squash 86166de0b9edde9af53da98dae5cc3f0529b3d4b reached Vercel production in Frankfurt. All 70 original URLs, 13 shared files and registry checks passed before migration. [Deploybase production](https://app.deploybase.eu/deployments/d5b4e69e-0061-4cfd-9458-f71d905fe092) now serves the 20-file search build from 29e6c8df053cb4d8ec5e156c4c3a716247059020. The locally retained ZIP hash is e6c7b17cd53f55130eb584fc5b4cdc80d67cf50e8241924b1a1cc27fe2fe3355. The static release checks passed repeatedly, including after cache settlement.

Search Console verified https://replay.apidojo.app/ via the company HTML file. The sitemap initially showed a fetch error, then Success with one discovered guide. The live test fetched the guide and recognized the self-canonical URL. The separate request to index failed. Do not equate discovery with inclusion or usage. Retain the ownership file in future releases.

[Portfolio #73](https://github.com/BallLightningAB/balllightning/pull/73) shipped as e045689a737c9a495a56d0450ea177302699e53c. All 52 production routes and 16 project links passed. The training sitemap now targets 69 course URLs. Keep the 1.1.0 registry setup location available as an HTTP 200 compatibility page with the replay canonical, and retain all pinned assets. Do not redirect the entire property or forward user queries to another host.
