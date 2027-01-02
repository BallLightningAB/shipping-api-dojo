# Privacy operations for Shipping API Dojo

Reviewed 1 January 2027. [Issue #50](https://github.com/BallLightningAB/shipping-api-dojo/issues/50) records verification and unresolved approvals. Keep personal data, tokens, signed contracts and correspondence out of GitHub. The operator is Ball Lightning AB. A monitored support mailbox and a backup owner still need confirmation.

## Handling a rights request

1. Record the date, case reference, request scope and responsible operator in a restricted register. Use info@balllightning.cloud for intake. Verify identity proportionately using an existing account channel. Never ask for passwords, raw tracking data or a full identity document by default.
2. Respond within one month. If an extension is justified, give the reasons within the first month. Explain any refusal, applicable complaint rights and route to judicial review. [EDPB guidance](https://www.edpb.europa.eu/sme/be-compliant/respect-individuals-rights_en) covers deadlines, identity checks and notifying recipients.
3. Identify the exact account and any verified previous addresses, subscription references and email provider IDs. Review the export, support messages, practice seeds, certificates, source accounts and delivery or billing events with missing user IDs. Match legacy records by verified references, including nested metadata. Never use a partial name or an email substring. Check verification records separately, including reset and magic-link formats. Revoke active sessions and invalidate account recovery links at the approved point in the process.
4. Review open subscriptions, pending callbacks, disputes, suppression requirements and legal holds first. Identify each retained record, basis, access restrictions, review date and owner. Preserve legally required financial evidence. Escalate ambiguous links and shared addresses. Require a reviewed case-specific selection before deletion. Neither a support request nor this drill authorizes an automatic purge.
5. For an approved erasure, preview row counts, review intended changes with a second operator, use a transaction and roll back on any unexpected count or unrelated change. Handle progress, merge snapshots, credentials, entitlements, certificates, unlinked verification and event rows explicitly. Only account, session and practice seed rows cascade from the user. Confirm closure across recipients and processors where applicable. Explain browser-local reset separately.
6. Verify account access is revoked and no eligible rows remain. Check queued retries cannot recreate erased links. Record residual holds and backup expiry. After any restore, reapply approved erasures before restoring access. Communicate the outcome privately and retain only necessary case evidence.

## Executable rehearsal

Run `pnpm exec vitest run --config vitest.config.ts src/lib/account/privacy-rehearsal.test.ts`. This creates an in-memory PostgreSQL database from the repository migrations, with a target and a control. It simulates a held invoice tied to the target subscription, checks all current application tables after two requests and restores the baseline. The test only uses synthetic IDs. It neither contacts processors nor exercises a live deletion service. The callback tests use synthetic signed deliveries, real signature verifiers, mocked email and diagnostics, and local database writes. Do not copy fixture SQL into production.

## Retention and transfers

| Service | Evidence and scope | Still required |
| --- | --- | --- |
| Static auditor | Browser inputs run locally. A hosting provider still sees requests. The operator of the calling agent may handle inputs. | Keep inputs redacted and verify host headers and logs. |
| Vercel | Frankfurt function execution confirmed. [Runtime logs](https://vercel.com/docs/logs/runtime) show a one-hour Hobby window. The [published DPA](https://vercel.com/legal/dpa) names Pro and Enterprise. | Obtain applicable agreement and confirm company eligibility, actual retention, other logs, access and transfer safeguards. |
| Neon | Project metadata confirmed AWS Frankfurt and 21,600 seconds of restore history. [History window](https://neon.com/docs/postgres/backup-restore/history-window) describes point-in-time recovery. | Verify provider backup expiry and processing terms separately. Session expiry and recovery windows do not delete stored rows. |
| Resend | [GDPR information](https://resend.com/security/gdpr) describes US processing, SCCs, DPF, a DPA at signup, 30 days for messages and logs on standard plans, and seven days for backups. Individual sent messages expire on schedule. | Confirm account plan, controller entity, executed copy, suppression and inbox scope. Replace or retire before an EU-only claim. |
| Creem | [Privacy policy §5](https://www.creem.io/privacy) gives 3.5 years after termination for contracts, seven years for accounting and generally five years after the relationship for due diligence. | Identify controller and processor roles by purpose. Independently document any local accounting obligations. |
| Sentry | Server diagnostics configured. Callback exceptions use fixed messages. [Data processing terms](https://docs.sentry.io/security-legal-pii/security/terms/). | Confirm organization region, plan, retention, filtering and agreement. Test other diagnostic paths before wider activation. |
| Statichost | [Hobby limits](https://www.statichost.eu/faq/) trigger contact. The [DPA](https://www.statichost.eu/dpa/) requires signatures. | The company sent an inquiry. Awaiting confirmation of eligibility, a €0 ceiling and processing terms. |
| Deploybase (TwanIT) | [DPA](https://deploybase.eu/dpa) applies on Free signup. Team access involves login cookies. Bunny.net retains CDN metadata in Germany for three days. Server logs last seven days. Analytics off. | EEA edge default, worldwide DNS and site copies outside the EEA. Publish only public files. Keep credentials, batches and account data out. Review [processor changes](https://deploybase.eu/subprocessors) and any future public rollout separately. |
| Alternative hosting | [Self-service hosting review](hosting-alternatives.md) covers deploybase, Netlify, Eurobase and Cloudflare. | The Free team has a [verified private preview](hosting-alternatives.md#verified-private-staging--31-december-2026). The [public static tool](https://shipping-replay-staging.on.deploybase.dev/agents/tracking-replay.html) is now separate. The training application remains on Vercel. |

The app retains structured delivery and billing records in its own database. New rows omit nested provider payloads. Existing records need a separate restricted review and lawful retention schedule. No historical deletion, automatic expiry job or legal approval has been performed. Keep the authenticated production export check deferred. Keep the canonical hostname, rights contacts and all callback paths live during any staging work.

## Restricted review and retention decisions

Reviewed 1 January 2027 for #50. The following limits are proposed operating rules pending controller approval. Current application code does not enforce these deadlines. A review count is never an instruction to delete.

- Run [the aggregate inventory](../../scripts/privacy-inventory.sql) as a read-only role against one identified database at a time. First check that the twelve application tables exist. An absent schema means the inventory does not apply. Do not initialize a database to make a review pass. Keep the results restricted. The rehearsal tests both the counts and unchanged rows against the actual migrations.
- The Free Neon project in Frankfurt showed no application tables on the primary and preview branches. A separate historical test branch contained the twelve tables. Aggregate equality checks matched the dev fixture addresses, subscription identifiers, provider and exact fixture payload shapes. The session and merge rows all mapped to those accounts. Neither billing nor email events were present. Expired sessions with device fields and older snapshots still need review. Treat network and device information as potentially personal even for test identities. No record values were exported or rows changed.
- Vercel confirms a production database variable but conceals its value. This does not establish a binding to any inspected branch. Verify the deployed endpoint using trusted operator metadata before account activation, any cleanup, or a claim about production data. The [Free plan comparison](https://neon.com/docs/introduction/plans) lists compliance features under Scale. The [platform terms](https://neon.com/platform-terms) reference a DPA. Neither establishes the contract and covered purposes for this specific account.
- The six-hour branch history window and [seven-day deleted-project recovery period](https://neon.com/docs/manage/projects) are separate. Neither confirms final expiry of every backup, fork, export or provider log. Inventory independent copies and recovery periods before closing erasures. After a restore, block access, reapply the restricted erasure register and verify the inventory before reopening.
- Mail routing points to Proton. MX records do not establish that the specific rights alias works or that a backup operator monitors it. Verify the alias, access delegation, recent delivery and responsibility for absence cover inside the company account. Monitor Deploybase owner notices separately. No test message was sent.

| Local record group | Review and proposed action |
| --- | --- |
| Sessions, verification and linked credentials | Review expired rows daily, remove expired tokens and session metadata within 24 hours after expiry when no hold applies. Revoke active credentials on closure. Review stored OAuth token fields for purpose and revoke unnecessary grants. |
| Progress, practice, entitlements and certificates | Keep while needed for active service. Review inactive accounts yearly and at closure. Check any separate certificate verification obligation before erasure. |
| Merge snapshots and delivery events | Review after 30 days. Remove debug copies and expired delivery details following case review. Retain the minimum suppression or dispute evidence separately with a reason and end date. |
| Billing and subscription records | Review nonempty payloads and indirect links immediately. Separate operational data from statutory evidence. Record the applicable country, record type, legal period, owner and expiry for each hold before disposal. |
| Test environments and rights case evidence | Review test environments at the end of each run and monthly until retired. Prefer disposable local fixtures. Review case records on closure, retaining only necessary proof with dated review of any hold. |

The inventory reports counts of accounts with stored token fields, expired sessions and verification rows, merge history older than 30 days, nonempty subscription payloads, populated event rows and older email events. A null review count means there is no automated rule for that category.

### Unmatched owners · 2 January 2027

Seven tables in the current migrations lack an enforced user relationship. The restricted query flags unmatched user IDs for progress, entitlements, certificates, merge events, subscriptions, billing events and email events. It counts a row once even when several flags apply. Null user IDs are included, since a legitimate provider event can arrive before an account can be identified. Linked records can still need review for age or payload content.

Confirm the read-only reviewer can see the relevant account and child rows on the same verified branch. Restricted visibility can make an existing account appear missing. Keep the aggregate output private. A missing match needs investigation and never authorizes deletion or reassignment. Review verified identifiers and applicable holds separately. The query cannot resolve nested ownership, statutory holds or erasure obligations.

The in-memory rehearsal checks matching, missing and null IDs with overlapping flags and compares snapshots before and after the query. No hosted database was queried or changed for this update.

## Static mirror processing assessment

Ball Lightning AB needs to deliver the requested public assets and protect availability. A static response requires network routing and request metadata. Short security logs can help investigate faults and abuse. Repeat audits work offline. No batch submission, account, forms, analytics, cross-site profiling or visitor identifier is needed. The [EDPB guidance](https://www.edpb.europa.eu/sme/be-compliant/process-personal-data-lawfully_en) requires weighing legitimate interests against individual rights.

Visitors can reasonably expect access logs. They may not expect global DNS, public file replication or that a URL can contain sensitive text. Mitigations are a public-file allowlist, no tracking, no-referrer, blocked browser connections, normal EEA edge delivery, short provider log windows, a local notice on entry pages and contact and objection rights. No secrets or personal files may be replicated. Keep real inputs out of paths, query strings and referrers. A user’s choice about WebMCP only controls page access. It cannot retroactively authorize requests, waive rights or fix missing processing terms. Separate agent providers can receive inputs under their own terms.

Publication was authorized for the separate static tool. Formal controller sign-off on necessity, retention and residual transfer risk remains unconfirmed. Review provider notices promptly and reassess on changes to processing, audience or hosting. If an incident occurs, contain it, record the awareness time, assess risk and follow [GDPR Articles 33 and 34](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng). If notification is required, the controller's 72-hour target runs from awareness. Do not wait for the full provider investigation. Assess high-risk notifications to affected people separately.

## Browser permission verification | 1 January 2027

The published mirror requires a page-level choice. The canonical guide at the #55 merge still registered automatically. The follow-up shares one permission flow across the builds. The host already receives request metadata on page load. Enabling WebMCP permits future local checks in that page, and separate agent providers may process inputs. A trusted browser event can be automated. It does not establish human acceptance or authorize other processing.

The tests use synthetic browser hosts on both document and navigator. They check the default state, a scripted click, refusal, offline repeats, withdrawal against a retained callback and reload. An embedded page cannot offer registration. Fresh Chromium contexts showed no cookies, local or session data, IndexedDB contents, Cache Storage or service workers before and after the checks. No outbound requests were observed during offline checks. The provider fixtures also cover cancellation while registration is pending. These results do not verify a real agent provider's handling of data or replace voluntary feedback.

### Production follow-up

[PR #56](https://github.com/BallLightningAB/shipping-api-dojo/pull/56) is live at `dfe2cc75dfa51d498f6a3d714197d1efb6dc19e5`. The [release evidence](tracking-replay-pilot.md#pr-56-production-verification--1-january-2027) records the deployment and two repeat checks. The production smoke test simulated a browser host, rejected a scripted click and declined access. It only ran bundled examples. The earlier opt-in and withdrawal tests used isolated fixtures.

Neither the Vercel integration list nor the deployment build log confirmed the active Neon branch. No credentials were collected. Do not infer the binding from the service region, a signed-out response or a similarly named branch. Limit any further check to an authorized operator comparing deployment configuration with provider endpoint metadata. Record only the match result and date.

## Diagnostic minimization · 2 January 2027

PR #63 verified twelve anonymous production routes and rights links. This does not confirm mailbox monitoring. The shared application logger now emits fixed operation, route and fallback tier labels. It replaces the original exception before calling Sentry. Regression tests exercise a synthetic address, cause, custom error name, query parameter, arbitrary field and non-error object. No live diagnostic event is needed for these tests.

The SDK can also capture events outside this wrapper. Review automatic exceptions, request paths, messages, tags, stack data, tracing and the standalone server bootstrap before treating diagnostics as verified. Retention and processor terms still need operator evidence. Avoid logging provider payloads or export contents while debugging.

## Automatic diagnostic events · 2 January 2027

The browser, application server and optional Node preload now use the same error filter. It builds a fresh event with a validated event ID, a fixed error description, grouping labels and configured deployment metadata. This discards arbitrary SDK fields, request paths, user context, nested exceptions, stack frames and messages. Events with attachments and performance transactions are dropped. Browser and process session integrations are excluded. Sampling variables no longer enable tracing. Browser reporting still needs both a public DSN and explicit build enablement.

An in-memory transport using the installed SDK received one filtered synthetic event and no attachment event. The synthetic address was absent from the serialized envelope. A separate preload check without a DSN created no client. No live provider test ran. This evidence covers application error handling only. It cannot verify infrastructure logs, all SDK envelope types, provider-side processing, retention or a controller decision. Inspect approved provider evidence separately before account activation.

## Account export lifecycle · 2 January 2027

Settings allows one in-flight account export. After the server returns the private response, the browser checks a fresh session without cookie caching. Both the session and user must still match the initiating account, and the response must belong to that user. A mismatch prevents file creation. Page dismissal and component cleanup cancel pending work. The temporary link and object URL are cleaned up even if the click fails. The browser reports that a download was requested because it cannot confirm the user saved the file.

Exercise these paths only with synthetic local accounts. The Chromium suite covers expiry, switching from the free account to the Pro account, page dismissal and a failed download click, in addition to five successful export roles. Cancellation cannot recall data already sent by the server or remove an existing file from the device. The authenticated production check remains deferred.

## Practice and certificate coverage · 2 January 2027

The version 1 export adds `practiceSummary`. It includes a count of saved configurations and the latest update for each supported area. Lesson, arena card and arena scenario rows are filtered by the authenticated user ID before aggregation. These counts cannot establish how many times someone practiced. Scope strings, raw seeds and row identifiers are excluded. An empty list means no matching rows. A null value means the practice table was unavailable on an older deployment. Other database errors fail the export.

Keep certificate access under manual review. The certificate table has an indexed user ID without a database foreign key to the account, and the application currently has no issuer workflow that establishes the link. Verify the record and owner before sharing any details. The self-service download excludes certificate credentials, share URLs and unstructured metadata. The Settings page and export notes direct users to support for detailed practice and certificate requests.

The in-memory rehearsal checks two accounts, distinct dates, unsupported areas, private markers, a missing table and an unrelated query failure. This does not establish which records exist in production.
