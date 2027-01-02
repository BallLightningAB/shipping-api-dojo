# Shipping tracking replay auditor

Use this when a replayed tracking webhook appears to contradict the carrier's current state. One batch contains 1–100 already redacted events for one shipment leg. The auditor can recommend keeping the trusted snapshot, refreshing it, or reviewing conflicting evidence. It never authenticates webhooks, looks up tracking numbers, fetches live data, changes orders, sends messages or issues refunds.

## Single-file MCP release

Download [shipping-replay-mcp-1.1.0.mjs](https://github.com/BallLightningAB/shipping-api-dojo/releases/download/tracking-replay-v1.1.0/shipping-replay-mcp-1.1.0.mjs) from [the versioned release](https://github.com/BallLightningAB/shipping-api-dojo/releases/tag/tracking-replay-v1.1.0). Compare its SHA-256 with the [public manifest](https://shipping.apidojo.app/agents/tracking-replay.json) before running it. Use the absolute path to the downloaded file instead of mcp.ts in the configuration below. The source archive includes the CLI, HTTP adapter and browser demo sources. The public domain serves documentation only. Never send tracking data to it.

## Run locally

Use Node 24.12 or later from this directory. The runtime has no third-party dependencies. No subscription, account, database, network call or package installation is required. The demo build uses Node's experimental TypeScript stripping API. The browser demo also works by opening the generated `dist/index.html` directly.

```powershell
Get-Content -Raw example.json | node cli.ts
node --test *.test.ts
node build.ts
node server.ts
```

On Unix, use `node cli.ts < example.json`. Open [the local demo](http://127.0.0.1:43192/). In a second terminal try the [OpenAPI document](http://127.0.0.1:43192/openapi.json) and a single audit. The JSON files generated in dist include the request, response, schemas and contract. The static demo uses local code only and does not expose a server API.

```sh
curl -fsS -H "Content-Type: application/json" --data-binary @example.json http://127.0.0.1:43192/v1/audit
```

Use curl.exe on Windows. The HTTP adapter intentionally binds to 127.0.0.1, accepts that exact host and port, refuses browser origins, disables caching and does not log requests. Do not expose it directly on the internet. Other programs on the same host can access loopback. Apply separate authentication, quota, TLS, observability and privacy controls before any managed use.

## Connect an agent

Use the following client configuration after replacing the path with the absolute local file. No daemon is needed for stdio. Clients vary in where they store configuration. Verify the client and any upstream model's data handling independently.

```json
{
  "mcpServers": {
    "shipping-replay": {
      "command": "node",
      "args": ["/absolute/path/to/tools/tracking-replay/mcp.ts"]
    }
  }
}
```

The stdio server offers one read-only tool, `audit_tracking_replay`, using MCP 2026-07-28 per-request discovery with support for 2025-11-25 and 2025-06-18 initialization. Call it with [the example](example.json) as arguments. Expect preserve, duplicate_event and late_scan. Only inspect the supplied batch. Never interpret a refresh recommendation as authority to make a paid lookup. A report covers one leg and cannot certify a complete history or guarantee cross-batch deduplication.

## Repeat use

Keep the same verified local file for subsequent calls. Import the [client template](site/agents/tracking-replay/mcp.json) with an absolute path and preserve other client entries. The [agent skill](site/agents/tracking-replay/SKILL.md) covers the operating procedure. The [synthetic cases](site/agents/tracking-replay/scenarios.json) exercise all three decisions. Send each input separately, repeat the first and compare results. Cache only the tool definition, never a shipment verdict. No background service or telemetry is needed.

Modern stdio clients can start with server/discover and use per-request metadata for 2026-07-28. Older clients can still initialize with their supported version. Version 1.1.0 changes discovery and reuse. The decision rules remain at 1.0.0.

## Safe mapping

Verify the source and freshness in your own system. Separate outbound and return events before projection. From [EasyPost](https://docs.easypost.com/guides/tracking-guide) use the tracker summary and tracking details. From [Shippo](https://docs.goshippo.com/tracking/tracking) use tracking_status and tracking_history. A shipment's latest scan time can differ from when you **observed** the trusted snapshot. Record that observation as asOf. Record each event's actual scan time as occurredAt and your integration's receipt time as receivedAt.

- Assign temporary surrogate references b_, s_ and e_ followed by 1–24 lowercase letters or digits. Preserve one stable event reference across receipts. Reject ambiguous identities. Keep the mapping with the caller. Never encode real identifiers, names, credentials, addresses, tracking numbers, payloads or free text in these fields.
- Use explicit ISO timestamps with T and Z or a numeric offset, at most three fractional digits. Unknown offset -00:00 is rejected. Supported status values are pre_transit, in_transit, out_for_delivery, delivered, exception, returned and unknown. Map only statuses you can justify. Do not invent missing times or identities.
- Set leg to outbound or return. Input is strict UTF-8 JSON with a 65,536-byte limit including whitespace for CLI and HTTP. Use a compact MCP message under 69,632 bytes including protocol fields, with normalized arguments no larger than 65,536 bytes.
- Sender-controlled fields can still contain personal information in a valid shape. Validate and minimize before calling. The tool does not verify signature provenance, snapshot freshness or a customer's retention policy.

## Decisions and limits

| Decision | Rule | Downstream action |
|---|---|---|
| review | Unknown status, clock reversal, conflicting facts for one ID or competing statuses at the same instant | Stop automated changes and investigate |
| refresh | A different status occurred after the trusted snapshot, with no review condition | Request a fresh snapshot through the caller's authorized workflow |
| preserve | Neither of the above | Keep the snapshot and retain evidence of duplicates or late scans |

Equal refs, event times and statuses are duplicates even when receipt times differ. A differing earlier status received after the snapshot is late. Evidence is sorted and deterministic. The auditor flags contradictions and does not implement carrier-specific state machines. It cannot catch a stale snapshot when the caller provides no contrary evidence. Invalid requests return a generic error. HTTP uses 400 for bad input, 413 for a large request, 415 for unsupported media and 403 for denied origins or hosts.

For contributor checks use the repository's frozen dependencies, `pnpm exec tsc --noEmit`, `pnpm exec biome check .`, `node build.ts` and `node browser-smoke.ts` with the project's Chromium installed. `node benchmark.ts` exercises two loopback cases with eight concurrent clients. It cannot size a production deployment by itself.

Released under the repository's AGPL-3.0 license. Include corresponding source and license when redistributing. See the repository LICENSE for terms.

## MCP Registry metadata

[`server.json`](server.json) identifies the local server as `io.github.BallLightningAB/shipment-tracking-webhook-replay`. Its [setup instructions](https://shipping.apidojo.app/agents/tracking-replay.html#mcp) link to the verified standalone release. A registry entry is for discovery. Use the existing local client configuration to run the server. Keep shipment data out of registry requests.

Run `node tools/tracking-replay/verify-registry.ts` from the repository root to verify the [public record](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.BallLightningAB%2Fshipment-tracking-webhook-replay/versions/1.1.0). The command sends four anonymous requests to the registry. It checks the exact metadata and active latest version, then reports where the entry appeared among the first 100 results for each of three fixed searches. A missing result exits nonzero. Search order may change. These checks do not measure installations or usage.

The manual workflow is scoped to the approved 1.1.0 listing. Only the repository owner can dispatch it on main. Preserve the exact case of the GitHub owner in the registry name. The job checks the exact file and publisher hashes, uses a short-lived GitHub identity and runs online validation before publication. The workflow was disabled after verification. Future changes require a separate release review.

## Check the live guide after release

From a clean checkout of the exact revision on production, run `node tools/tracking-replay/verify-canonical.ts` from the repository root with Node 24.12 or later. No account or environment file is required. The command builds the expected files locally and makes 13 anonymous GET requests to the fixed origin `https://shipping.apidojo.app`. It never follows redirects or links from a response. The host can log request metadata. Run once after the deployment is ready and again after edge caches have settled.

A mismatch fails the command. Check the revision and deployment alias first, then inspect the reported file, headers or digest. Do not copy production files into the expected build. The check covers file identity, browser permission controls, guide headers, indexing directives and agent metadata. Use the Chromium tests for behavior and Search Console for actual indexing. The Deploybase mirror has a separate revision and verifier.

## Build the independent static site

Copy this directory alone from a clean checkout, including the license. From that directory run `node build-site.ts` with Node 24.12.0. No install, application build, environment variables, credentials or database are needed. From the repository root the equivalent is `pnpm build:agent-site`. Run `node --test *.test.ts` for the offline distribution checks.

For a deploybase trial run `node build-site.ts --deploybase` and use **only** `dist/deploybase`. This changes the staging header pattern to `/*` as required by [deploybase](https://docs.deploybase.eu/concepts/deployments/#custom-response-headers). A dashboard upload publishes directly. For a test use a [CLI preview](https://docs.deploybase.eu/guides/deploy-prebuilt/) after the organization has accepted the terms. Neither build uploads files.

Use this build on a **private branch preview only**. The Deploybase sign-in redirect sets a ten-minute access-state cookie. The custom `404.html` keeps the security headers on missing preview routes. The [deployment guide](https://docs.deploybase.eu/concepts/deployments/) warns of a soft 404 while the [changelog](https://app.deploybase.eu/changelog) reports a fix. Verify the real HTTP status and header policy separately before considering a public site.

The Deploybase build also adds hosting limits to both HTML pages and the manifest. All three site builds keep WebMCP off until the user enables it on the top-level page. Ask the user to make this choice themselves. Withdrawal blocks further calls, even if a browser retains the callback. Reloading resets access. Bundled cases and offline use remain available. Run `node preview-smoke.ts` with the repository Playwright installation to test the invitation, a deep link, refusal, cancellation during registration, withdrawal and reload at two widths.

After verifying an actual preview origin, run `node preview-invite.ts https://YOUR-SLUG.previews.deploybase.eu` with the real hostname. Give testers the resulting `dist/preview-invitation.html` separately. It stays outside the upload and refuses to overwrite an existing invitation. Do not distribute raw preview URLs as a substitute. Opening one already contacts the host. Include a working link to the corresponding preview source before sharing.

For a Statichost trial serve **only** `dist/site` at a separate test origin. Include the hidden `.well-known` directory. The supplied statichost.yml assumes the extracted source directory as its root. Keep the corresponding source archive with each build. The separate `dist/index.html` is a local demo.

- Configure the host to apply `_headers` to every response, including directory indexes. Verify noindex on the guide, MIME types for JavaScript, JSON and Markdown, no fallback on missing files, and no tracking injection. Keep the trial private if these checks fail. Noindex does not restrict access.
- Keep production discovery URLs pointing at shipping.apidojo.app. The app builds the same files using `node scripts/build-agent-assets.mjs`, excluding staging headers and the standalone homepage. Editorial links and download links intentionally open the existing public sites.
- The standalone directory has no account routes, provider callbacks, Google verification or course pages. Never replace the live domain with this directory. Before a host change, preserve those routes and the existing sitemap, test both origins and rehearse rolling back to the prior deployment.
- No host is provisioned by building. Confirm company eligibility, agreed processing terms and zero charges before staging.

## Reproduce the agent release

Use Node 24.12.0 from the source checkout. In tools/tracking-replay run the following commands. The first builds the standalone file and compares the static public metadata with the source. When intentionally cutting a new release, use --publish-docs to update those files first. In this checkout all required documents live in site/. If editing the skill, keep the repository copy under skills/tracking-replay identical. The older v1.1.0 release archive retains its original layout.

```sh
node release.ts --check-docs
node dist/shipping-replay-mcp-1.1.0.mjs --self-test
node --test *.test.ts
```

The runtime uses only Node built-ins. Verify the SHA-256 of the downloaded file with Get-FileHash on Windows or shasum -a 256 on macOS and Linux. Remove the MCP client entry and downloaded file to uninstall. No service is registered.


## Live free agent tool

[Open the guide](https://replay.apidojo.app/agents/tracking-replay.html) or read the [machine-readable manifest](https://replay.apidojo.app/agents/tracking-replay.json). The old provider address permanently redirects to this host. The separate team preview requires login.

## Search release

Build the indexable site only from a reviewed commit with `node build-site.ts --search FULL_COMMIT_SHA`. Upload only the contents of `dist/search` (20 files). Check `node verify-mirror.ts --search FULL_COMMIT_SHA` twice at least 90 seconds apart. The release includes the Search Console proof, crawler policy and a sitemap containing just the self-canonical guide. The landing page and machine resources stay out of search results. The older mirror command below is intentionally unindexed and is retained for rollback.

## Prepare the independent Deploybase mirror

The Free project's assigned production address contains the word staging. It is distinct from the private branch URL. Keep the existing guide canonical and the mirror unindexed. Build from a clean Git export, using its full commit hash for the public source link. These commands create files locally and do not deploy anything.

```sh
# Verify the published deployment against its source revision.
origin=https://replay.apidojo.app
revision=8d2a8ff39faa8ae79c88332462dc2833b10e1bba
# For a new release, use its clean checkout and full revision instead.
# The original rollback origin is https://shipping-replay-staging.on.deploybase.dev
node --test mirror.test.ts site.test.ts
node preview-smoke.ts
node build-site.ts --mirror "$origin" "$revision"
```

The tests build into separate fixture directories. Package only the 17 files in `dist/mirror`, including the hidden skill index and both routing files. Never promote the private preview. The mirror has different rights information and no team login. Agents should stay on its own origin for instructions, examples and schemas. GitHub hosts the source and release downloads.

After an authorized release to that address, run `node verify-mirror.ts "$origin" "$revision"` from the exact source, then repeat after the provider's cache purge. The verifier checks 15 served files, two aliases and ten missing routes. A redirect, login cookie, changed content, unexpected MIME type, missing security header or wrong status fails the check. Follow the [release and recovery checks](../../specs/current-changes/hosting-alternatives.md#independent-mirror-candidate) before linking the mirror anywhere.


### Upload boundary for authorized production releases

Prefer the [CLI ZIP upload](https://docs.deploybase.eu/guides/deploy-prebuilt/). Package the **contents** of `tools/tracking-replay/dist/mirror` at the archive root. Confirm `index.html`, `_headers`, `_redirects` and `.well-known/agent-skills/index.json` are present. Compare every path and byte against a clean build. Check the exact ZIP hash before upload. Select only the verified project on Free with analytics off. The CLI publishes ZIP uploads to production by default.

If the dashboard opens a folder picker, select only that final **mirror** directory. Never select the repository, `dist`, a source export, the private preview or a directory containing other builds. Cancel if the selection is empty or unexpected. The first public release contained 17 files and 60.3 KB. After a failed selection, check production history before retrying. Keep the known good archive for recovery. See the [release record](../../specs/current-changes/hosting-alternatives.md#public-deploybase-release--1-january-2027).
