import { expect, type Page } from '@playwright/test';

export type DemoRole = 'patient' | 'doctor' | 'admin';

/** Signs in to a sample account. There is no button for this: only test and local servers allow it. */
export async function loginAs(page: Page, role: DemoRole) {
  const signedIn = await page.request.post('/api/v1/auth/demo', { data: { role } });
  expect(signedIn.ok()).toBe(true);
  await page.goto(role === 'admin' ? '/admin' : '/app');
  await expect(page).toHaveURL(role === 'admin' ? /\/admin$/ : /\/app$/);
}

export async function logout(page: Page) {
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page).toHaveURL('/');
}
