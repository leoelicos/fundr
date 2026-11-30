import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

export const DEMO = { email: 'sal@example.com', password: 'password12345', name: 'Sal' };

export async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    targets: v.nodes.map((n) => n.target.join(' ')).slice(0, 5),
  }));
  expect(summary, JSON.stringify(summary, null, 2)).toEqual([]);
}

let counter = 0;
export function uniqueName(prefix = 'e2e') {
  counter += 1;
  // Workers share one database; add randomness so two workers can't collide.
  const random = Math.random().toString(36).slice(2, 6);
  return `${prefix}${Date.now().toString(36)}${random}${counter}`;
}

export async function signUp(page: Page, name = `Tester ${uniqueName('')}`) {
  const email = `${uniqueName('u')}@example.com`;
  // Let React hydrate first so typing can't race with it.
  await page.goto('/login', { waitUntil: 'networkidle' });
  const form = page.getByRole('region', { name: 'Sign up' });
  await form.getByLabel('Your name').fill(name);
  await form.getByLabel('Your email').fill(email);
  await form.getByLabel('New password', { exact: true }).fill('correct horse battery');
  await form.getByRole('button', { name: 'Sign up' }).click();
  await expect(page.getByRole('heading', { level: 1, name: `Hi, ${name}` })).toBeVisible();
  return { name, email };
}

export async function logIn(page: Page, email = DEMO.email, password = DEMO.password) {
  await page.goto('/login', { waitUntil: 'networkidle' });
  const form = page.getByRole('region', { name: 'Log in' });
  await form.getByLabel('Email').fill(email);
  await form.getByLabel('Password', { exact: true }).fill(password);
  await form.getByRole('button', { name: 'Log in' }).click();
}

export async function launchProject(page: Page, name = `Launch ${uniqueName('')}`) {
  await page.goto('/profile', { waitUntil: 'networkidle' });
  const form = page.getByRole('region', { name: 'Start a project' });
  await form.getByLabel('Project name').fill(name);
  await form.getByLabel('Tagline').fill('A project made by the end-to-end tests.');
  await form.getByLabel('Description').fill('It exists to be backed, then deleted.');
  await form.getByLabel('Category').selectOption('design');
  await form.getByLabel('Funding goal').fill('2,000');
  await form.getByRole('button', { name: 'Launch project' }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  return name;
}
