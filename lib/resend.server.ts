import 'server-only';

// Minimal Resend client over fetch (no SDK dependency).
// https://resend.com/docs - POST /emails, Idempotency-Key kept for 24h.

export type SendInput = {
  from: string;
  to: string[];
  replyTo: string;
  subject: string;
  text: string;
  idempotencyKey?: string;
};

export async function sendEmail(apiKey: string, input: SendInput): Promise<boolean> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };
  if (input.idempotencyKey) headers['Idempotency-Key'] = input.idempotencyKey.slice(0, 256);

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      from: input.from,
      to: input.to,
      reply_to: input.replyTo,
      subject: input.subject,
      text: input.text,
    }),
  });
  if (!res.ok) {
    console.error('resend: send failed', res.status, await res.text().catch(() => ''));
  }
  return res.ok;
}
