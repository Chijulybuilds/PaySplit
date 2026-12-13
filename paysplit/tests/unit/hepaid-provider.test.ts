import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

process.env.DATABASE_URL = "postgresql://u:p@localhost/db";
process.env.HEPAID_SECRET_KEY = "hp_test_sk_unit";
process.env.HEPAID_BASE_URL = "https://hepaid.test/v1";

type Mock = { status: number; body: unknown };

/** Queue fake HePaid responses; records every request for assertions. */
function fakeFetch(...responses: Mock[]) {
  const calls: { url: URL; init: RequestInit }[] = [];
  const queue = [...responses];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: URL, init: RequestInit) => {
      calls.push({ url: new URL(String(url)), init });
      const next = queue.shift() ?? { status: 500, body: null };
      return new Response(JSON.stringify(next.body), { status: next.status });
    }),
  );
  return calls;
}

const ok = (data: unknown): Mock => ({ status: 200, body: { success: true, data, error: null } });
const err = (status: number, code: string, message = code): Mock => ({
  status,
  body: { success: false, data: null, error: { code, message } },
});

const transfer = (status: string) => ({ id: "tr_1", reference: "ps_c_0_a1", status, failureReason: null });

const input = {
  amountKobo: 5_000_000,
  providerRef: "ps_c_0_a1",
  narration: "PaySplit: Mum",
  target: {
    bankCode: "058",
    bankName: "GTBank",
    accountNumber: "0123456789",
    accountName: "ADEBAYO FUNKE",
    providerRecipientCode: null,
  },
};

let hepaid: typeof import("@/server/providers/hepaid").hepaidProvider;
beforeAll(async () => {
  hepaid = (await import("@/server/providers/hepaid")).hepaidProvider;
});
afterEach(() => vi.unstubAllGlobals());

describe("HePaid provider: transfers", () => {
  it("sends amount in kobo, the attempt reference, and uses it as the idempotency key", async () => {
    const calls = fakeFetch(ok(transfer("Pending")));
    const res = await hepaid.initiateTransfer(input);

    expect(res).toMatchObject({ status: "pending", transferCode: "tr_1" });
    const call = calls[0]!;
    expect(call.url.pathname).toBe("/v1/transfers");
    const headers = call.init.headers as Record<string, string>;
    expect(headers["Idempotency-Key"]).toBe("ps_c_0_a1");
    expect(headers.Authorization).toBe("Bearer hp_test_sk_unit");
    const body = JSON.parse(String(call.init.body));
    expect(body).toMatchObject({ reference: "ps_c_0_a1", amount: 5_000_000, currency: "NGN" });
    expect(body.recipient.accountName).toBe("ADEBAYO FUNKE");
  });

  it("maps every HePaid status", async () => {
    for (const [hp, ours] of [
      ["Pending", "pending"],
      ["Processing", "pending"],
      ["Succeeded", "success"],
      ["Failed", "failed"],
      ["Reversed", "reversed"],
    ] as const) {
      fakeFetch(ok(transfer(hp)));
      expect((await hepaid.initiateTransfer(input)).status).toBe(ours);
    }
  });

  it("treats a definitive refusal (422) as a failure with a readable reason", async () => {
    fakeFetch(err(422, "insufficient_balance"));
    const res = await hepaid.initiateTransfer(input);
    expect(res.status).toBe("failed");
    expect(res.reason).toMatch(/balance is too low/i);
  });

  it("throws on a server error: the outcome is unknown, so it must not be reported as failed", async () => {
    fakeFetch(err(500, "internal_error"));
    await expect(hepaid.initiateTransfer(input)).rejects.toThrow();
  });

  it("throws when HePaid is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("ECONNRESET")));
    await expect(hepaid.initiateTransfer(input)).rejects.toThrow(/could not reach hepaid/i);
  });

  it("on duplicate_reference, reports the existing transfer instead of failing or resending", async () => {
    const calls = fakeFetch(err(409, "duplicate_reference"), ok(transfer("Succeeded")));
    const res = await hepaid.initiateTransfer(input);
    expect(res.status).toBe("success");
    expect(calls).toHaveLength(2);
    expect(calls[1]!.url.pathname).toBe("/v1/transfers/ps_c_0_a1");
    expect(calls[1]!.init.method).toBe("GET");
  });

  it("refuses amounts below HePaid's ₦1 minimum without calling the API", async () => {
    const calls = fakeFetch();
    const res = await hepaid.initiateTransfer({ ...input, amountKobo: 50 });
    expect(res.status).toBe("failed");
    expect(calls).toHaveLength(0);
  });

  it("lookupTransfer returns null for an unknown reference", async () => {
    fakeFetch(err(404, "not_found"));
    expect(await hepaid.lookupTransfer("nope")).toBeNull();
  });
});

describe("HePaid provider: banks, names, accounts", () => {
  it("lists NGN banks sorted and de-duplicated", async () => {
    fakeFetch(
      ok([
        { code: "058", name: "GTBank" },
        { code: "044", name: "Access Bank" },
        { code: "058", name: "GTBank" },
      ]),
    );
    const banks = await hepaid.listBanks();
    expect(banks.map((b) => b.code)).toEqual(["044", "058"]);
  });

  it("resolves an account name", async () => {
    const calls = fakeFetch(ok({ accountName: "ADEBAYO FUNKE", accountNumber: "0123456789", bankCode: "058" }));
    const res = await hepaid.resolveAccount("0123456789", "058");
    expect(res.accountName).toBe("ADEBAYO FUNKE");
    expect(calls[0]!.url.searchParams.get("bankCode")).toBe("058");
  });

  it("creates a dedicated account with the identity and a stable idempotency key", async () => {
    const calls = fakeFetch(
      ok({
        id: "va_1",
        reference: "psva_u1",
        status: "Active",
        accounts: [{ bankCode: "035", bankName: "Wema Bank", accountNumber: "9900112233", accountName: "PAUL CLARKE" }],
      }),
    );
    const res = await hepaid.virtualAccounts!.create({
      reference: "psva_u1",
      email: "paul@example.com",
      name: "Paul Clarke",
      identity: { type: "Nin", number: "12345678901" },
    });
    expect(res).toMatchObject({ status: "active", accountNumber: "9900112233", bankName: "Wema Bank" });
    expect((calls[0]!.init.headers as Record<string, string>)["Idempotency-Key"]).toBe("va:psva_u1");
    expect(JSON.parse(String(calls[0]!.init.body)).identity).toEqual({ type: "Nin", number: "12345678901" });
  });
});
