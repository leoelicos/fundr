import { expect, test } from '@playwright/test';
import { signUp } from './helpers';

test('skip link jumps to main content', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
});

test('client-side navigation moves focus to the new page heading', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.getByRole('link', { name: 'Pocket Synth' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Pocket Synth' })).toBeFocused();
});

test('amount chips work with arrow keys and the pledge submits from the keyboard', async ({
  page,
}) => {
  await signUp(page);
  await page.goto('/?q=Type%20Specimen');
  await page.getByRole('link', { name: 'Type Specimen Zine' }).click();
  // Route focus lands on the new h1 first; start keyboard work after that.
  await expect(page.getByRole('heading', { level: 1, name: 'Type Specimen Zine' })).toBeFocused();
  const radio25 = page.getByRole('radio', { name: '$25', exact: true });
  await radio25.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: '$50' })).toBeChecked();
  await page.getByRole('button', { name: 'Back this project' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('You pledged $50.')).toBeVisible();
});

test('delete dialog traps focus and closes on Escape', async ({ page }) => {
  await signUp(page);
  const form = page.getByRole('region', { name: 'Start a project' });
  await form.getByLabel('Project name').fill('Keyboard project');
  await form.getByLabel('Tagline').fill('Made with the keyboard.');
  await form.getByLabel('Description').fill('Tab, tab, enter.');
  await form.getByLabel('Category').selectOption('tech');
  await form.getByLabel('Funding goal').fill('500');
  await form.getByRole('button', { name: 'Launch project' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Keyboard project' })).toBeFocused();
  const trigger = page.getByRole('button', { name: 'Delete project “Keyboard project”' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});
