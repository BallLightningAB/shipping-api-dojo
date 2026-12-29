# Tracking replay pilot | 29 December 2026

The [local auditor](../../tools/tracking-replay/README.md) runs independently from the parked course. A synthetic batch of two late receipts with the same event ID preserves the trusted delivered status and records both a late scan and duplicate. A newer contradiction requests a refresh. Conflicting facts require review. The caller verifies the snapshot and removes personal data before invoking the tool.

Verified 52 tests including command-line, scoped HTTP and MCP behavior, deterministic input permutations, and invalid input handling. Chromium validated both 375px and 1280px cases. The main application passed 161 tests and 14 public browser checks. Five tiered checks remain unverified. No production change, marketplace, billing, telemetry, real customer inputs or new accounts. Issue #40 remains open.

The local benchmark reports response sizes and loopback latency. Network, compute under sustained load, TLS, tenant isolation, billing and logging need separate hosted evaluation. Do not expose the loopback server directly or claim EU hosting based on this local experiment.

## Free agent distribution

The distribution adds a standalone JavaScript MCP server, an agent manifest under /agents/tracking-replay.json and an installation guide under /agents/tracking-replay.html. Release tests exercise the exact compiled file, its synthetic self-test, tools/list, structured output, invalid calls and schema parity. The public website serves documentation and synthetic examples only. Use the local MCP adapter or run the separate loopback HTTP server. The first release is free with no billing path. A future managed offer would require evidence of agent demand, separate hosting approval and per-use spending limits.

Record the squash SHA, stable production checks and released artifact digests in the release evidence after publication. Public availability is distinct from organic discovery.
