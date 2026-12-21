// Office hours application: the one shape both the form (client) and the
// API route (server) agree on. Validation lives here so the server never
// trusts what the browser already checked.

export const OFFICE_HOURS_TO = 'chris@lawfulshenanigans.com';

export const LIMITS = {
  name: 100,
  email: 254,
  area: 200,
  goals: 2000,
} as const;

export type Application = {
  name: string;
  email: string;
  area: string;
  goals: string;
};

export type ValidationResult =
  | { ok: true; value: Application }
  | { ok: false; errors: Partial<Record<keyof Application, string>> };

// Deliberately loose: one @, something on each side, a dot in the domain.
// The real check is whether a reply reaches them.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(input: Record<string, unknown>, key: string): string {
  const v = input[key];
  return typeof v === 'string' ? v.trim() : '';
}

export function validateApplication(input: unknown): ValidationResult {
  const obj = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const value: Application = {
    name: field(obj, 'name'),
    email: field(obj, 'email'),
    area: field(obj, 'area'),
    goals: field(obj, 'goals'),
  };
  const errors: Partial<Record<keyof Application, string>> = {};

  if (!value.name) errors.name = 'Please tell me your name.';
  else if (value.name.length > LIMITS.name) errors.name = `Keep it under ${LIMITS.name} characters.`;

  if (!value.email) errors.email = 'I need an email to get back to you.';
  else if (value.email.length > LIMITS.email || !EMAIL_RE.test(value.email))
    errors.email = "That email doesn't look right.";

  if (!value.area) errors.area = 'Pick a domain or area, even a rough one.';
  else if (value.area.length > LIMITS.area) errors.area = `Keep it under ${LIMITS.area} characters.`;

  if (!value.goals) errors.goals = 'A sentence or two is plenty.';
  else if (value.goals.length > LIMITS.goals) errors.goals = `Keep it under ${LIMITS.goals} characters.`;

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value };
}

// Subject lines and issue titles: strip anything that could break one.
function oneLine(s: string): string {
  return s.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

export function applicationTitle(app: Application): string {
  return `${oneLine(app.name)}, ${oneLine(app.area)}`.slice(0, 200);
}

// The review repo's GitHub Action reads the applicant back out of this
// marker, so it must survive any text the applicant typed: JSON with < and >
// escaped can never close the HTML comment early.
export const MARKER_PREFIX = '<!-- office-hours-applicant ';
export function applicantMarker(app: Application): string {
  const json = JSON.stringify({ name: app.name, email: app.email })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e');
  return `${MARKER_PREFIX}${json} -->`;
}

// Quote the applicant's text so markdown in it renders as plain text-ish and
// can't fake headings or the decision instructions.
function quote(s: string): string {
  return s
    .split(/\r?\n/)
    .map((l) => `> ${l.replace(/[<>]/g, (c) => (c === '<' ? '&lt;' : '&gt;'))}`)
    .join('\n');
}

export function buildIssueBody(app: Application, receivedAt: Date): string {
  return [
    applicantMarker(app),
    '**Name**',
    quote(app.name),
    '',
    '**Email**',
    quote(app.email),
    '',
    '**Domain / area of interest**',
    quote(app.area),
    '',
    '**What they hope to get out of it**',
    quote(app.goals),
    '',
    `_Received ${receivedAt.toISOString()} via star-stack.io/office-hours._`,
    '',
    '---',
    'To decide: add the `accepted` or `declined` label. The Action emails the applicant, comments here and closes the issue.',
  ].join('\n');
}

export function buildNotifyEmail(app: Application, receivedAt: Date, issueUrl: string | null) {
  const text = [
    'New office hours application from star-stack.io',
    '',
    `Name: ${app.name}`,
    `Email: ${app.email}`,
    `Domain/area of interest: ${app.area}`,
    '',
    'What they hope to get out of it:',
    app.goals,
    '',
    `Received: ${receivedAt.toISOString()}`,
    '',
    issueUrl
      ? `Review it here (label accepted or declined): ${issueUrl}`
      : 'WARNING: the review issue could not be created. This email is the only copy.',
  ].join('\n');
  return { subject: `[Office Hours] ${applicationTitle(app)}`, text };
}
