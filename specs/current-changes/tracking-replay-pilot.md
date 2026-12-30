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
