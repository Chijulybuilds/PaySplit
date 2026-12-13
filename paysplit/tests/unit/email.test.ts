import { describe, expect, it } from "vitest";

process.env.DATABASE_URL = "postgresql://u:p@localhost/db";

describe("email rendering", () => {
  it("escapes anything user-controlled so a beneficiary label can't inject HTML", async () => {
    // mailer.ts is server-only; the render helpers are pure, so import via the module path.
    const { renderEmail, escapeHtml } = await import("@/server/email/mailer");
    const { html, text } = renderEmail({
      title: "A transfer failed",
      body: '₦50,000 to <img src=x onerror=alert(1)> "Mum" failed',
      ctaLabel: "View",
      ctaUrl: "https://example.com/a?b=1&c=2",
    });
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
    expect(html).toContain("&amp;c=2");
    expect(text).toContain("https://example.com/a?b=1&c=2");
    expect(escapeHtml(`<>&"`)).toBe("&lt;&gt;&amp;&quot;");
  });
});
