import 'server-only';

// Opens one issue per office hours application in the private review repo.
// Token: fine-grained PAT, Issues read/write on that one repo only.

export async function createApplicationIssue(
  token: string,
  repo: string,
  title: string,
  body: string,
): Promise<string | null> {
  const res = await fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title, body, labels: ['pending'] }),
  });
  if (!res.ok) {
    console.error('office-hours: issue create failed', res.status, await res.text().catch(() => ''));
    return null;
  }
  const json = (await res.json()) as { html_url?: string };
  return json.html_url ?? null;
}
