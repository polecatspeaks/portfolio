import {
  applicantMarker,
  applicationTitle,
  buildIssueBody,
  buildNotifyEmail,
  LIMITS,
  MARKER_PREFIX,
  OFFICE_HOURS_TO,
  validateApplication,
} from './office-hours';

const good = { name: 'Ada Lovelace', email: 'ada@example.com', area: 'Cloud', goals: 'Learn things.' };

describe('validateApplication', () => {
  it('accepts a complete application and trims it', () => {
    const r = validateApplication({ ...good, name: '  Ada Lovelace  ' });
    expect(r).toEqual({ ok: true, value: good });
  });

  it('requires every field', () => {
    const r = validateApplication({});
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['area', 'email', 'goals', 'name']);
  });

  it('rejects a malformed email', () => {
    const r = validateApplication({ ...good, email: 'not-an-email' });
    expect(r.ok).toBe(false);
  });

  it('enforces length limits', () => {
    const r = validateApplication({ ...good, goals: 'x'.repeat(LIMITS.goals + 1) });
    expect(r.ok).toBe(false);
  });

  it('ignores non-string and non-object input', () => {
    expect(validateApplication(null).ok).toBe(false);
    expect(validateApplication({ ...good, name: 42 }).ok).toBe(false);
  });
});

describe('issue and email text', () => {
  it('routes to the address Chris gave', () => {
    expect(OFFICE_HOURS_TO).toBe('chris@lawfulshenanigans.com');
  });

  it('keeps titles on one line', () => {
    expect(applicationTitle({ ...good, name: 'Ada\r\nBcc: x@y.z' })).not.toMatch(/[\r\n]/);
  });

  it('writes a marker the review Action can parse back, even with hostile input', () => {
    const app = { ...good, name: 'Eve --> <script>', email: 'eve@example.com' };
    const marker = applicantMarker(app);
    expect(marker.startsWith(MARKER_PREFIX)).toBe(true);
    // Same regex as the review repo's scripts/send-decision.mjs.
    const m = buildIssueBody(app, new Date(0)).match(/<!-- office-hours-applicant (\{.*?\}) -->/);
    expect(m).not.toBeNull();
    expect(JSON.parse(m![1])).toEqual({ name: app.name, email: app.email });
  });

  it('quotes applicant text so it cannot inject raw HTML into the issue', () => {
    const body = buildIssueBody({ ...good, goals: '<img src=x>\n# heading' }, new Date(0));
    expect(body).toContain('> &lt;img src=x&gt;');
    expect(body).toContain('> # heading');
  });

  it('links the issue in the notification, or warns when there is none', () => {
    expect(buildNotifyEmail(good, new Date(0), 'https://github.com/o/r/issues/1').text).toContain(
      'https://github.com/o/r/issues/1',
    );
    expect(buildNotifyEmail(good, new Date(0), null).text).toContain('WARNING');
  });
});
