import { POST } from './route';

const good = { name: 'Ada Lovelace', email: 'ada@example.com', area: 'Cloud', goals: 'Learn.' };
const req = (body: unknown) =>
  new Request('https://star-stack.io/api/office-hours', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const ENV = {
  RESEND_API_KEY: 're_test',
  OFFICE_HOURS_FROM: 'Office Hours <oh@star-stack.io>',
  OFFICE_HOURS_GITHUB_TOKEN: 'ghp_test',
  OFFICE_HOURS_REPO: 'polecatspeaks/office-hours-applications',
};

let fetchMock: jest.Mock;
beforeEach(() => {
  Object.assign(process.env, ENV);
  fetchMock = jest.fn(async (url: string) =>
    url.includes('api.github.com')
      ? new Response(JSON.stringify({ html_url: 'https://github.com/x/y/issues/1' }), { status: 201 })
      : new Response('{}', { status: 200 }),
  );
  global.fetch = fetchMock as unknown as typeof fetch;
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  for (const k of Object.keys(ENV)) delete process.env[k];
  jest.restoreAllMocks();
});

test('valid application opens a pending issue and emails Chris with reply-to the applicant', async () => {
  const res = await POST(req(good));
  expect(res.status).toBe(200);
  const [ghCall, mailCall] = fetchMock.mock.calls;
  expect(ghCall[0]).toBe('https://api.github.com/repos/polecatspeaks/office-hours-applications/issues');
  expect(JSON.parse(ghCall[1].body).labels).toEqual(['pending']);
  expect(mailCall[0]).toBe('https://api.resend.com/emails');
  const mail = JSON.parse(mailCall[1].body);
  expect(mail.to).toEqual(['chris@lawfulshenanigans.com']);
  expect(mail.reply_to).toBe('ada@example.com');
  expect(mail.text).toContain('https://github.com/x/y/issues/1');
});

test('invalid application returns 422 and sends nothing', async () => {
  const res = await POST(req({ ...good, email: 'nope' }));
  expect(res.status).toBe(422);
  expect(fetchMock).not.toHaveBeenCalled();
});

test('honeypot filled: pretends success, sends nothing', async () => {
  const res = await POST(req({ ...good, website: 'spam.example' }));
  expect(res.status).toBe(200);
  expect(fetchMock).not.toHaveBeenCalled();
});

test('bad JSON and oversize bodies are rejected', async () => {
  expect((await POST(req('{nope'))).status).toBe(400);
  expect((await POST(req('x'.repeat(20000)))).status).toBe(413);
});

test('missing configuration fails the request with 503, not the build', async () => {
  delete process.env.RESEND_API_KEY;
  const res = await POST(req(good));
  expect(res.status).toBe(503);
  expect(fetchMock).not.toHaveBeenCalled();
});

test('still succeeds when only one copy reaches Chris', async () => {
  fetchMock.mockImplementation(async (url: string) =>
    url.includes('api.github.com') ? new Response('', { status: 500 }) : new Response('{}', { status: 200 }),
  );
  expect((await POST(req(good))).status).toBe(200);
});

test('fails with 502 when both the issue and the email fail', async () => {
  fetchMock.mockImplementation(async () => new Response('', { status: 500 }));
  expect((await POST(req(good))).status).toBe(502);
});
