import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('home page shows live numbers and real open times', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Book a doctor');
  await expect(page.getByLabel('dbys in numbers')).toContainText('doctors');
  await expect(
    page.getByRole('list', { name: 'Doctors with open times' }).getByRole('link').first(),
  ).toBeVisible();
  await expect(page).toHaveTitle(/dbys/);
});

test('search finds doctors by specialty and keeps filters in the address', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Specialty or doctor name').fill('cardio');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL(/\/doctors\?q=cardio/);
  const cards = page.getByRole('article');
  await expect(cards.first()).toBeVisible();
  await expect(cards.first()).toContainText('Cardiology');
  await page.reload();
  await expect(page.getByRole('searchbox', { name: /Search by doctor/ })).toHaveValue('cardio');
});

test('signed-out visitors are sent to sign in and come back afterwards', async ({ page }) => {
  const account = { email: `visitor-${Date.now()}@example.com`, password: 'e2e-visitor-password' };
  await page.request.post('/api/v1/auth/register', {
    data: { firstName: 'Return', lastName: 'Visitor', ...account },
  });
  await page.request.post('/api/v1/auth/onboarding', { data: { phone: '9000000099', city: 'Pune' } });
  await page.request.post('/api/v1/auth/logout');

  await page.goto('/app/appointments');
  await expect(page).toHaveURL(/\/login\?next=%2Fapp%2Fappointments/);
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Password').fill(account.password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL(/\/app\/appointments$/);
});

test('sign-in asks for email and password and hides Google when it is not set up', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
  await expect(page.getByRole('button', { name: /Continue as/i })).toHaveCount(0);
  await expect(page.getByTestId('google-sign-in')).toHaveCount(0);
});

test('unknown pages and unknown API routes fail cleanly', async ({ page, request }) => {
  await page.goto('/no/such/page');
  await expect(page.getByRole('heading', { name: 'We can’t find that page' })).toBeVisible();
  const response = await request.get('/api/v1/nothing-here');
  expect(response.status()).toBe(404);
  expect(response.headers()['content-type']).toContain('application/json');
});

test('the public API never leaks private fields', async ({ request }) => {
  const list = await request.get('/api/v1/doctors');
  const text = await list.text();
  for (const secret of ['password', 'email', 'phone', 'googleId'])
    expect(text.toLowerCase()).not.toContain(secret.toLowerCase());
  expect((await request.get('/api/v1/admin/stats')).status()).toBe(401);
  expect((await request.get('/api/v1/me/dashboard')).status()).toBe(401);
});

for (const path of ['/', '/doctors', '/doctors/dr-kavita-bose', '/login', '/symptoms', '/contact']) {
  test(`accessibility: ${path} has no serious problems`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    // Let the entrance animation finish, or the colours are measured half way through a fade.
    await page.waitForTimeout(2000);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(
      serious.map(
        (v) =>
          `${v.id}: ${v.nodes
            .map((n) => n.target.join(' '))
            .slice(0, 3)
            .join(', ')}`,
      ),
    ).toEqual([]);
  });
}
