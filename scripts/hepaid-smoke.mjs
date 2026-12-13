#!/usr/bin/env node
/**
 * Checks that your HePaid test key works, from YOUR machine:
 *   node --env-file=.env.local scripts/hepaid-smoke.mjs
 * Optional: SMOKE_BANK_CODE=058 SMOKE_ACCOUNT=0123456789 to also test a name enquiry.
 * Never prints the key.
 */
const key = process.env.HEPAID_SECRET_KEY;
const base = (process.env.HEPAID_BASE_URL ?? "https://hepaid-be-dev-14573850302.europe-west1.run.app/v1").replace(/\/+$/, "");

if (!key) {
  console.error("HEPAID_SECRET_KEY is not set. Run with: node --env-file=.env.local scripts/hepaid-smoke.mjs");
  process.exit(1);
}
console.log(`Key mode: ${key.startsWith("hp_test_") ? "TEST" : "NOT A TEST KEY"}  |  base: ${base}`);

async function get(path, query) {
  const url = new URL(base + path);
  for (const [k, v] of Object.entries(query ?? {})) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${key}` } });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

const banks = await get("/banks", { currency: "NGN" });
if (banks.status === 200 && banks.json?.success) {
  console.log(`✔ banks: ${banks.json.data.length} NGN banks (e.g. ${banks.json.data.slice(0, 3).map((b) => `${b.name} ${b.code}`).join(", ")})`);
} else {
  console.log("✘ banks failed:", banks.status, banks.json?.error?.code ?? "", banks.json?.error?.message ?? "");
}

const bankCode = process.env.SMOKE_BANK_CODE;
const account = process.env.SMOKE_ACCOUNT;
if (bankCode && account) {
  const r = await get("/banks/resolve", { currency: "NGN", bankCode, accountNumber: account });
  console.log(r.json?.success ? `✔ name enquiry: ${r.json.data.accountName}` : `✘ name enquiry failed: ${r.json?.error?.code} ${r.json?.error?.message}`);
} else {
  console.log("– skipped name enquiry (set SMOKE_BANK_CODE and SMOKE_ACCOUNT to test it)");
}
