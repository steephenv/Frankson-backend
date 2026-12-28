import { loadEnv } from '../config/env.js';

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Sends through Resend if configured. Never throws: a guest's letter must not fail because of email. */
async function send(subject, rows) {
  const { RESEND_API_KEY, EMAIL_FROM, NOTIFY_EMAILS } = loadEnv();
  if (!RESEND_API_KEY || !EMAIL_FROM || NOTIFY_EMAILS.length === 0) return;
  const body = rows.map(([label, value]) =>
    `<p style="margin:0 0 12px"><span style="color:#766457">${escapeHtml(label)}</span><br>${escapeHtml(value).replaceAll('\n', '<br>')}</p>`).join('');
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: NOTIFY_EMAILS,
        subject: subject.replace(/[\r\n]+/g, ' '),
        html: `<div style="font:16px/1.6 Georgia,serif;color:#302B28;background:#F5F0E8;padding:32px">${body}</div>`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) console.error('Resend rejected an email:', response.status, await response.text());
  } catch (error) {
    console.error('Email could not be sent:', error.message);
  }
}

export const notifyNewWish = (wish) => send(`A new letter from ${wish.name}`, [
  ['From', `${wish.name}, ${wish.relationship}`],
  ['Letter', wish.message],
  ['Next step', 'It is already on the website. You can take it down in the dashboard.'],
]);
