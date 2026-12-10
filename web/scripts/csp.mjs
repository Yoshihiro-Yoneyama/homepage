import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const [indexHtml, output] = process.argv.slice(2);
const html = readFileSync(indexHtml, "utf8");
const hashes = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
  ([, body]) => `'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`,
);
if (hashes.length === 0) {
  throw new Error(`${indexHtml} にインラインのスクリプトが見つかりません`);
}

const policy = [
  "default-src 'self'",
  `script-src 'self' ${hashes.join(" ")}`,
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

writeFileSync(output, `add_header Content-Security-Policy "${policy}" always;\n`);
console.log(`CSP: ${hashes.length} inline scripts allowed by hash`);
