export function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendResendEmail(opts: {
  apiKey: string;
  from: string;
  to: string[];
  subject: string;
  html: string;
}): Promise<void> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${opts.apiKey.trim()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: opts.from,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
    }),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(text || `Resend ${res.status}`);
  }
}

export function orderLinesHtml(rawLines: unknown): string {
  if (!Array.isArray(rawLines) || rawLines.length === 0) return "";
  return rawLines
    .map((row) => {
      const l = row as { name?: unknown; qty?: unknown; lineTotalMxn?: unknown };
      const n = typeof l.name === "string" ? l.name : "Artículo";
      const q = typeof l.qty === "number" ? l.qty : 0;
      const t = typeof l.lineTotalMxn === "number" ? l.lineTotalMxn.toFixed(2) : "";
      return `<tr><td>${esc(n)}</td><td style="text-align:right">${q}</td><td style="text-align:right">${esc(t)} MXN</td></tr>`;
    })
    .join("");
}

export function wrapEmailHtml(title: string, bodyInner: string): string {
  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;background:#f4f4f5;font-family:'Segoe UI',system-ui,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:520px;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">
        <tr><td style="background:linear-gradient(135deg,#1278e9,#082454);padding:28px 24px;color:#fff;">
          <h1 style="margin:0;font-size:22px;font-weight:700;">${esc(title)}</h1>
          <p style="margin:10px 0 0;font-size:14px;opacity:.95;">JJ Hermanos SA de CV</p>
        </td></tr>
        <tr><td style="padding:24px;color:#18181b;font-size:15px;line-height:1.6;">
          ${bodyInner}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
