---
name: tracking-replay
description: Audit a redacted shipment tracking webhook history against a trusted snapshot. Use when an agent encounters duplicate scans, a late in-transit update after delivery, one event ID with conflicting statuses or scan times within a leg or a decision about refreshing shipment status. Requires existing data for one shipment leg. Cannot look up a tracking number, authenticate a webhook or act on a shipment.
---

# Tracking replay

Use the local MCP tool `audit_tracking_replay` for evidence before changing a support workflow. No account or carrier key is needed. Use synthetic data for setup.

## Choose one execution path

- Prefer an already connected, verified local tool. A search result or documentation link alone cannot run it.
- In a WebMCP-capable browser, open the [guide](https://shipping.apidojo.app/agents/tracking-replay.html#browser) and check the page tool list. Ask the user to enable WebMCP themselves. Never accept on their behalf. If declined, use the local CLI or examples. If enabled, call `audit_tracking_replay` with the same normalized input. Read the report directly. Stop on any error or missing required field. The page processes input in memory. Recheck availability after navigation.
- With Node.js and no MCP client, use the [verified source archive and CLI](https://shipping.apidojo.app/agents/tracking-replay.html#cli). Pipe one JSON batch per process. Require a zero exit status and parse the report from stdout. Otherwise follow the local MCP setup below.
- Without an execution path, explain the limitation and refer to the examples. Do not claim to have audited a shipment.

## Connect once with local MCP

1. Check the client's available tools first. If the tool is already connected, reuse it. Otherwise, when local installation is authorized, read the [manifest](https://shipping.apidojo.app/agents/tracking-replay.json) and obtain the versioned JavaScript file. Verify its SHA-256 against the manifest and the release checksums. Stop on mismatch. Never execute a download directly from a pipe.
2. Run `node <verified-file> --self-test` with Node.js 24.12 or later. Compare the JSON with the [expected report](https://shipping.apidojo.app/agents/tracking-replay/report.json). Configure the local stdio client using the manifest's mcp command and the actual absolute file path. Do not overwrite existing servers or enable unrelated permissions.
3. For each [synthetic test case](https://shipping.apidojo.app/agents/tracking-replay/scenarios.json), call the tool with the **input** object only. Compare structuredContent with **expected**. Repeat the first case after the others to verify isolation. Reuse the same verified file and client configuration on later runs. Review upgrades separately.

## Check a batch

- Verify snapshot source and freshness upstream. Only use redacted data. Remove tracking numbers, names, credentials, locations and free text before passing input to an agent. The documentation host accepts no shipment data.
- Use the [input schema](https://shipping.apidojo.app/agents/tracking-replay/input.json). Assign opaque batch, shipment and event references. Use one stable event reference for retries of the same event. Keep duplicates so the tool can identify them.
- Use a separate call per shipment leg. Keep outbound and return events apart. If a conflict spans legs or batches, stop for upstream review. This tool cannot reconcile those records. Require a trusted status and observation time, actual scan times and receipt times with explicit UTC offsets. Do not invent missing times or identifiers. Stop on unclear leg boundaries or incomplete evidence. Never silently truncate over 100 events or aggregate partial results into a complete verdict.
- Send only the normalized batch as tool arguments. Check isError, batchRef, shipmentRef and scope. On failure report that no reliable decision is available. The tool has no cross-batch memory. Never reuse a previous verdict as the answer to a new case.
- Report the decision, reasons, evidenceRefs and ruleVersion. Preserve means keep the snapshot. Refresh means obtain a new snapshot through a separately authorized workflow. Review means stop automatic changes for investigation. A recommendation does not authorize notifications, refunds, carrier calls or other writes.
