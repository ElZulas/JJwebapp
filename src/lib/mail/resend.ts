export function mailFromAddress(): string {
  return (
    process.env.DELIVERY_MAIL_FROM?.trim() ||
    process.env.MAIL_FROM?.trim() ||
    "JJ Hermanos <onboarding@resend.dev>"
  );
}

export function adminNotifyEmail(): string | null {
  const v = process.env.ADMIN_ORDER_NOTIFY_EMAIL?.trim();
  return v && v.includes("@") ? v : null;
}

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendResendEmail(opts: {
  to: string[];
  subject: string;
  html: string;
}): Promise<void> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) {
    console.warn("[resend] RESEND_API_KEY no configurada, correo omitido.");
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: mailFromAddress(),
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
    }),
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(text || `Resend HTTP ${res.status}`);
  }
}

export function wrapEmailHtml(title: string, inner: string): string {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"/></head>
<body style="margin:0;background:#f4f4f5;font-family:system-ui,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table width="100%" style="max-width:520px;background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="background:#1278e9;color:#fff;padding:20px 24px"><h1 style="margin:0;font-size:20px">${esc(title)}</h1>
<p style="margin:8px 0 0;font-size:13px;opacity:.9">JJ Hermanos SA de CV</p></td></tr>
<tr><td style="padding:24px;color:#18181b;font-size:15px;line-height:1.55">${inner}</td></tr>
</table></td></tr></table></body></html>`;
}

export { esc };
