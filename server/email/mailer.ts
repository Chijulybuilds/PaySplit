import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { serverEnv } from "@/lib/env";

let transporter: Transporter | null = null;

export function emailConfigured(): boolean {
  const env = serverEnv();
  return Boolean(env.SMTP_PASSWORD && env.MAIL_FROM);
}

function getTransporter(): Transporter {
  if (transporter) return transporter;
  const env = serverEnv();
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465, // 465 = implicit TLS; 587 = STARTTLS
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return transporter;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** A small, accessible, table-free transactional email. All dynamic text is escaped. */
export function renderEmail(input: { title: string; body: string; ctaLabel?: string; ctaUrl?: string }) {
  const cta =
    input.ctaLabel && input.ctaUrl
      ? `<p style="margin:24px 0 0"><a href="${escapeHtml(input.ctaUrl)}" style="background:#33a7f5;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600;display:inline-block">${escapeHtml(input.ctaLabel)}</a></p>`
      : "";
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f7f7f7;font-family:Inter,Arial,sans-serif;color:#0f324a">
<div style="max-width:520px;margin:0 auto;padding:32px 20px">
<p style="font-weight:700;font-size:18px;margin:0 0 20px">PaySplit</p>
<div style="background:#fff;border-radius:14px;padding:28px;border:1px solid #e1e1e1">
<h1 style="font-size:20px;margin:0 0 12px">${escapeHtml(input.title)}</h1>
<p style="font-size:15px;line-height:1.6;margin:0;color:#414141">${escapeHtml(input.body)}</p>${cta}
</div>
<p style="font-size:12px;color:#7c7c7c;margin:20px 0 0">This is a test-mode demo. No real money moves. You can turn emails off in Settings.</p>
</div></body></html>`;
  const text = `${input.title}\n\n${input.body}${input.ctaUrl ? `\n\n${input.ctaLabel ?? "Open"}: ${input.ctaUrl}` : ""}\n`;
  return { html, text };
}

/**
 * Send one email through ZeptoMail SMTP. Returns false (never throws) when
 * email isn't configured or the send fails: a notification must never break a
 * money movement.
 */
export async function sendEmail(input: {
  to: string;
  subject: string;
  title: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
}): Promise<boolean> {
  if (!emailConfigured()) return false;
  const { html, text } = renderEmail(input);
  try {
    await getTransporter().sendMail({
      from: serverEnv().MAIL_FROM,
      to: input.to,
      subject: input.subject,
      html,
      text,
    });
    return true;
  } catch (e) {
    console.error("[email] send failed", e instanceof Error ? e.message : e);
    return false;
  }
}
