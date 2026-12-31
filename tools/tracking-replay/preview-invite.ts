import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const previewOrigin =
	/^https:\/\/[a-z\d][a-z\d-]{0,61}[a-z\d]\.previews\.deploybase\.eu\/?$/;

// Hand this file to a tester separately. Loading the preview itself already discloses metadata.
export async function invitation(origin: string) {
	if (!previewOrigin.test(origin)) {
		throw new Error("Provide a plain HTTPS Deploybase preview origin");
	}
	const target = new URL(origin).origin;
	const notice = await readFile(
		new URL("./preview-notice.html", import.meta.url),
		"utf8"
	);
	return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex">
<meta http-equiv="x-dns-prefetch-control" content="off">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action ${target}">
<title>Before opening the replay preview</title>
<style>
body{max-width:42rem;margin:3rem auto;padding:0 6vw;font:1rem/1.6 system-ui;color:#153832;background:#f6f5ee}
h1{font:2.2rem/1.15 Georgia,serif}a{color:#145c50}button{background:#153832;color:white;border:0;border-radius:4px;padding:.65rem 1rem;font:inherit;cursor:pointer}
form{padding-block:1.5rem}label{display:block;margin-bottom:1rem}code{overflow-wrap:anywhere}
</style></head>
<body><main><h1>Before you open the shipment replay preview</h1>
<p>This invitation works offline. Opening the preview connects to <code>${target}</code>.</p>
${notice}
<form action="${target}/agents/tracking-replay.html#browser" method="get" autocomplete="off">
<label><input type="checkbox" required> I understand the hosting limits and want to visit the preview.</label>
<button type="submit">Open the preview</button>
</form>
<p>Prefer to stay offline? Close this file. You can use the downloaded CLI without visiting Deploybase.</p>
</main></body></html>\n`;
}

if (import.meta.main) {
	const html = await invitation(process.argv[2] ?? "");
	const dir = join(import.meta.dirname, "dist");
	await mkdir(dir, { recursive: true });
	await writeFile(join(dir, "preview-invitation.html"), html, { flag: "wx" });
}
