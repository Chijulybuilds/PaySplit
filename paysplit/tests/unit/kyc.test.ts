import { describe, expect, it } from "vitest";

process.env.DATABASE_URL = "postgresql://u:p@localhost/db";

describe("KYC input handling", () => {
  it("normalises Nigerian phone numbers to +234", async () => {
    const { normalisePhone } = await import("@/server/services/kyc.service");
    expect(normalisePhone("0803 456 7890")).toBe("+2348034567890");
    expect(normalisePhone("+234 803 456 7890")).toBe("+2348034567890");
    expect(normalisePhone("8034567890")).toBe("+2348034567890");
  });

  it("validates the profile step", async () => {
    const { profileSchema } = await import("@/server/services/kyc.service");
    expect(profileSchema.safeParse({ country: "NG", phone: "08034567890" }).success).toBe(true);
    expect(profileSchema.safeParse({ country: "NG", phone: "12345" }).success).toBe(false);
    expect(profileSchema.safeParse({ country: "GH", phone: "08034567890" }).success).toBe(false);
  });

  it("only accepts an 11-digit BVN/NIN and a bounded photo", async () => {
    const { identitySchema } = await import("@/server/services/kyc.service");
    const photo = "A".repeat(5000);
    expect(identitySchema.safeParse({ idType: "Nin", idNumber: "70123456789", selfie: photo }).success).toBe(true);
    expect(identitySchema.safeParse({ idType: "Bvn", idNumber: "1234567890", selfie: photo }).success).toBe(false);
    expect(identitySchema.safeParse({ idType: "Bvn", idNumber: "1234567890a", selfie: photo }).success).toBe(false);
    expect(identitySchema.safeParse({ idType: "Nin", idNumber: "70123456789", selfie: "x" }).success).toBe(false);
    expect(identitySchema.safeParse({ idType: "Nin", idNumber: "70123456789", selfie: "A".repeat(3_000_000) }).success).toBe(false);
  });

  it("strips a data-URL prefix before sending the photo to Dojah", async () => {
    const { cleanBase64 } = await import("@/server/providers/kyc");
    expect(cleanBase64("data:image/jpeg;base64,AAAA BBBB")).toBe("AAAABBBB");
  });
});
