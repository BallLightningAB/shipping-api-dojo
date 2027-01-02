# Manual activation checks · 1 January 2027

[Issue #40](https://github.com/BallLightningAB/shipping-api-dojo/issues/40) remains open. The original local branch points to 76152b6, already an ancestor of main. Its May notes described enabled checkout links. The current [Plans page](https://shipping.apidojo.app/plans) pauses new subscriptions and links to the free auditor, training, settings and billing support. Do not activate payments to satisfy an old test.

## Public evidence

On 98fb6c6 an anonymous Chromium session restricted to same-origin GET requests received HTTP 200 and a primary heading on all twelve routes. It finished with zero cookies. A separate hydrated Plans check confirmed the paused state and no Creem buttons.

- Home and plans
- REST, SOAP and cross-track hubs
- /lesson/rest-1-http-semantics
- Arena, wiki and directory
- Privacy, cookies and settings

## Repeatable anonymous check · 2 January 2027

Run `node scripts/check-public-activation.mjs` after installing the locked dependencies. All twelve routes passed against c085d15. The script makes anonymous GET requests to the production course origin only. It rejects redirects, unexpected cookies, missing primary headings, missing rights links and a return of Creem checkout on Plans. It checks the replay destination without opening it.

The check reads server-rendered HTML. It cannot verify hydration, scripts that write storage, mailbox delivery, authenticated exports or provider controls. The original May notes are superseded. Closing the branch leaves the activation issue open.

## Remaining work

Keep authenticated account and export testing deferred until a disposable account is approved. Verify production database binding and schema separately. Creem entitlement transitions, Resend delivery and Sentry scrubbing need an authorized provider test context. Preserve existing subscriber support. These are training app checks and are independent of the static replay host.
