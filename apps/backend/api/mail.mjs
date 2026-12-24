// Outgoing email (onboarding invites, password resets, notifications).
// Sends through the Resend HTTP API when FI_RESEND_API_KEY and FI_MAIL_FROM are set on the backend,
// e.g. FI_MAIL_FROM="Fun Intended <no-reply@funintended.com>". Without them nothing is sent and callers
// fall back to showing the link to the admin.
export const mailConfigured = () => !!(process.env.FI_RESEND_API_KEY && process.env.FI_MAIL_FROM);

export async function sendMail({ to, subject, html, text, replyTo }) {
  if (!mailConfigured()) { console.log(`[mail] not configured, skipped "${subject}" to ${to}`); return { sent: false, reason: 'Email sending is not set up yet' }; }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.FI_RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: process.env.FI_MAIL_FROM, to: [to], subject, html, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) { const t = await r.text().catch(() => ''); console.error('[mail] send failed', r.status, t); return { sent: false, reason: `Email provider error ${r.status}` }; }
    return { sent: true };
  } catch (e) { console.error('[mail] send failed', e); return { sent: false, reason: e.message }; }
}

const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// A simple branded email body with one button.
export function buttonEmail({ heading, lines = [], button, url, company = 'Fun Intended' }) {
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1b2559">
  <h2 style="color:#1b2559">${escHtml(heading)}</h2>${lines.map((l) => `<p style="font-size:15px;line-height:1.5">${escHtml(l)}</p>`).join('')}
  <p style="margin:28px 0"><a href="${escHtml(url)}" style="background:#f97316;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold">${escHtml(button)}</a></p>
  <p style="font-size:12px;color:#6b7280">If the button doesn't work, copy this link into your browser:<br>${escHtml(url)}</p>
  <p style="font-size:12px;color:#6b7280">${escHtml(company)} · powered by Fun Intended</p></div>`;
  const text = `${heading}\n\n${lines.join('\n\n')}\n\n${button}: ${url}`;
  return { html, text };
}
