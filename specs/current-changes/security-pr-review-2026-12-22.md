# Security review of PR #44 (2026-12-22)

[PR #44](https://github.com/BallLightningAB/shipping-api-dojo/pull/44) was the only open PR. Its base was already the latest main, f39c84c (#43). The prior changelog entry now records that squash merge.

## Findings

- The original Dependabot commit 4f98dbf removed the lockfile overrides. Both the local frozen install and the Vercel preview failed with ERR_PNPM_LOCKFILE_CONFIG_MISMATCH. The full audit reported 24 advisories including two critical Seroval findings. Main had 12 advisories.
- Rebuilt from main with pnpm 10.23.0. Keep the existing overrides in pnpm-workspace.yaml alongside build permissions. The lockfile resolves Vite 8.4.5, Minimatch 11.0.10, Semver 6.3.2 and ws 8.23.4. The restored Glob override uses Minimatch 11.
- Also patched Better Auth to 1.7.31, parse5 to 8.1.1, postcss-selector-parser to 7.1.8 and Domutils to 4.1.0. Scoped the Domutils major change to htmlparser2 and exercised React Email plain-text conversion locally without sending mail.
- The existing GitHub Gitleaks workflow tolerates scan failures. Run a blocking local scan and inspect the hosted job before merging. Changes to repository security policy are outside this dependency patch.

## Verification

Frozen installation, full and production audits (zero advisories), 161 unit and integration tests, Drizzle check, lint, formatting, typecheck and the Vercel-preset build passed. Kept unrelated Ultracite import sorting out of this patch. Sentry CLI install scripts stayed disabled.

The first sandbox run could not find the installed Chromium binary. All 19 Chromium checks passed serially with zero skips or retries, including English metadata and five signed-in tiers. The successful run used the normal browser cache and existing fake accounts on the isolated test branch. No shared environment was seeded. The app declares English and has no Paraglide catalogs or translated routes.

## Merge and production verification

On December 22 the updated preview and GitHub checks passed. After at least 60 seconds the base and head were unchanged and no review threads were open. The [squash merge](https://github.com/BallLightningAB/shipping-api-dojo/commit/787721d8a380bc50d7af9203dbdd8b8251b476fe) on main was `787721d8a380bc50d7af9203dbdd8b8251b476fe`. Its tree matched the tested PR head `00a3964`.

[Vercel production](https://vercel.com/balllightning-team/shipping-api-dojo/CSyVpxXyvwMk55EchqPPKCLtCp2T) reached Ready and served [shipping.apidojo.app](https://shipping.apidojo.app). Chromium verified HTTP 200, English language metadata and the expected headings on `/`, `/learn/rest`, `/learn/soap`, `/plans` and `/settings`. No page exceptions or failed same-origin document, script or stylesheet responses were observed. Both CodeQL analyses and the Gitleaks job passed. The local staged scan found no leaks.

GitHub marked all five [Dependabot alerts](https://github.com/BallLightningAB/shipping-api-dojo/security/dependabot) fixed.

| Alert | Package | Severity | Resolved version |
| --- | --- | --- | --- |
| #93 | minimatch | Low | 11.0.10 |
| #94 | ws | High | 8.23.4 |
| #95 | vite | Critical | 8.4.5 |
| #96 | semver | Medium | 6.3.2 |
| #97 | better-auth | High | 1.7.31 |

On December 23 the production alias still pointed to this deployment. The GitHub API confirmed zero open Dependabot, code-scanning and secret-scanning alerts. The PR queue was empty and a fresh `pnpm audit` reported no known vulnerabilities. These are point-in-time results.

The expanded public checks are recorded in the [readiness checklist](issue-5-final-production-readiness-plan.md). The site remains parked. Public rendering and local tier tests do not establish hosted account or payment readiness.
