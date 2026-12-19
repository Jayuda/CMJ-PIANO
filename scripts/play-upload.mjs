#!/usr/bin/env node
// Upload satu AAB ke Google Play lewat Play Developer API (tanpa dependensi).
// Dipanggil oleh build.sh:
//   node scripts/play-upload.mjs --key sa.json --package com.x.y --aab app.aab \
//     --track internal --status completed --name 1.2.3
import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";

const args = {};
for (let i = 2; i < process.argv.length; i += 2) {
  args[process.argv[i].replace(/^--/, "")] = process.argv[i + 1];
}
for (const k of ["key", "package", "aab"]) {
  if (!args[k]) {
    console.error(`Argumen --${k} wajib diisi.`);
    process.exit(2);
  }
}
const track = args.track ?? "internal";
const status = args.status ?? "completed";

const b64url = (v) => Buffer.from(v).toString("base64url");

async function call(url, init, what) {
  const res = await fetch(url, init);
  const text = await res.text();
  let body;
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    body = { raw: text };
  }
  if (!res.ok) {
    const msg = body?.error?.message ?? body?.error_description ?? body?.raw ?? text;
    throw new Error(`${what} gagal (HTTP ${res.status}): ${msg}`);
  }
  return body;
}

async function accessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const unsigned =
    b64url(JSON.stringify({ alg: "RS256", typ: "JWT" })) +
    "." +
    b64url(
      JSON.stringify({
        iss: sa.client_email,
        scope: "https://www.googleapis.com/auth/androidpublisher",
        aud: sa.token_uri,
        iat: now,
        exp: now + 3600,
      }),
    );
  const signature = createSign("RSA-SHA256").update(unsigned).sign(sa.private_key, "base64url");
  const body = await call(
    sa.token_uri,
    {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: `${unsigned}.${signature}`,
      }),
    },
    "Login service account",
  );
  return body.access_token;
}

async function main() {
  const sa = JSON.parse(readFileSync(args.key, "utf8"));
  if (!sa.client_email || !sa.private_key || !sa.token_uri) {
    throw new Error("File --key bukan JSON service account (butuh client_email, private_key, token_uri).");
  }
  const aab = readFileSync(args.aab);
  const auth = { authorization: `Bearer ${await accessToken(sa)}` };
  const json = { ...auth, "content-type": "application/json" };
  const pkg = encodeURIComponent(args.package);
  const api = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}`;
  const uploadApi = `https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${pkg}`;

  const edit = await call(`${api}/edits`, { method: "POST", headers: json, body: "{}" }, "Membuka edit");

  console.log(`Mengirim ${(aab.length / 1048576).toFixed(1)} MB...`);
  const bundle = await call(
    `${uploadApi}/edits/${edit.id}/bundles?uploadType=media`,
    { method: "POST", headers: { ...auth, "content-type": "application/octet-stream" }, body: aab },
    "Upload AAB",
  );
  console.log(`versionCode ${bundle.versionCode} diterima.`);

  await call(
    `${api}/edits/${edit.id}/tracks/${encodeURIComponent(track)}`,
    {
      method: "PUT",
      headers: json,
      body: JSON.stringify({
        track,
        releases: [{ name: args.name, versionCodes: [String(bundle.versionCode)], status }],
      }),
    },
    `Mengatur track ${track}`,
  );

  await call(`${api}/edits/${edit.id}:commit`, { method: "POST", headers: auth }, "Commit edit");
  console.log(`Rilis ${args.name ?? bundle.versionCode} masuk track ${track} (${status}).`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
