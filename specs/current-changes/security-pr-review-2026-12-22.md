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

Check the updated PR preview and GitHub checks, wait at least 60 seconds after they settle, then recheck the branch tips and reviews before merging. Verify the resulting production deployment and public pages. Hosted sign-in, email delivery and paid checkout remain outside the parked artifact acceptance scope.
