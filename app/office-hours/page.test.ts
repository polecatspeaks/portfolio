import * as fs from 'fs';

describe('office hours page', () => {
  const page = fs.readFileSync(require.resolve('./page.tsx'), 'utf8');
  const form = fs.readFileSync(require.resolve('./OfficeHoursForm.tsx'), 'utf8');

  it('is statically rendered with real metadata', () => {
    expect(page).toMatch(/export const dynamic = ['"]force-static['"]/);
    expect(page).toMatch(/title:\s*['"]Office Hours['"]/);
    expect(page).toMatch(/openGraph:/);
  });

  it("states the owner's session details (monthly, 60 to 90 minutes, group)", () => {
    expect(page).toMatch(/Once a month/);
    expect(page).toMatch(/60 to 90/);
    expect(page).toMatch(/group/);
  });

  it('asks for the four fields with labelled inputs', () => {
    for (const id of ['name', 'email', 'area', 'goals']) {
      expect(form).toContain(`htmlFor="${id}"`);
      expect(form).toContain(`id="${id}"`);
    }
  });

  it('posts to the same-origin API route (CSP connect-src self)', () => {
    expect(form).toContain("fetch('/api/office-hours'");
  });
});
