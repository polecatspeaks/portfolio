import {
  applicationTitle,
  buildIssueBody,
  buildNotifyEmail,
  OFFICE_HOURS_TO,
  validateApplication,
} from '../../../lib/office-hours';
import { createApplicationIssue } from '../../../lib/github-issues.server';
import { sendEmail } from '../../../lib/resend.server';

// Takes an office hours application, opens an issue for it in the private
// review repo (labelled `pending`) and emails Chris a copy with the issue
// link. Deciding happens in that repo: its GitHub Action emails the applicant
// when Chris labels the issue `accepted` or `declined`. Nothing is stored on
// this site (Law 5 amendment, 2026-12-21).
//
// Env (set in Vercel, never NEXT_PUBLIC_):
//   RESEND_API_KEY             - Resend API key with send access
//   OFFICE_HOURS_FROM          - verified sender, e.g. "Office Hours <office-hours@star-stack.io>"
//   OFFICE_HOURS_GITHUB_TOKEN  - fine-grained PAT, Issues read/write on the review repo only
//   OFFICE_HOURS_REPO          - owner/name of the review repo
// Missing env fails the request (503), not the build, so a missing key can
// never take the rest of the site down (Law 4).

export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 16 * 1024;

function json(status: number, body: unknown) {
  return Response.json(body, { status });
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return json(413, { error: 'Too large.' });

  let input: unknown;
  try {
    input = JSON.parse(raw);
  } catch {
    return json(400, { error: 'Bad request.' });
  }

  // Honeypot: a hidden field people never see. Bots fill it; pretend success.
  if (input && typeof input === 'object' && (input as Record<string, unknown>).website) {
    return json(200, { ok: true });
  }

  const result = validateApplication(input);
  if (!result.ok) return json(422, { errors: result.errors });

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.OFFICE_HOURS_FROM;
  const ghToken = process.env.OFFICE_HOURS_GITHUB_TOKEN;
  const repo = process.env.OFFICE_HOURS_REPO;
  if (!apiKey || !from || !ghToken || !repo) {
    console.error('office-hours: missing RESEND_API_KEY, OFFICE_HOURS_FROM, OFFICE_HOURS_GITHUB_TOKEN or OFFICE_HOURS_REPO');
    return json(503, { error: 'Applications are not open right now.' });
  }

  const app = result.value;
  const now = new Date();
  const issueUrl = await createApplicationIssue(
    ghToken,
    repo,
    applicationTitle(app),
    buildIssueBody(app, now),
  );
  const { subject, text } = buildNotifyEmail(app, now, issueUrl);
  const emailed = await sendEmail(apiKey, {
    from,
    to: [OFFICE_HOURS_TO],
    replyTo: app.email,
    subject,
    text,
  });

  // Either copy reaching Chris is enough; only fail if both were lost.
  return issueUrl || emailed
    ? json(200, { ok: true })
    : json(502, { error: 'Could not send right now. Please try again later.' });
}
