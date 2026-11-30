import { expect, test } from '@playwright/test';
import { DEMO, expectNoAxeViolations, launchProject, logIn, signUp } from './helpers';

const publicPages = [
  ['home', '/'],
  ['filtered home', '/?category=education&status=ended&sort=funded'],
  ['empty search', '/?q=zzzznothing'],
  ['project', '/project/1'],
  ['funded project', '/project/3'],
  ['ended project', '/project/7'],
  ['login', '/login'],
  ['accessibility statement', '/accessibility'],
  ['404', '/does-not-exist'],
] as const;

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`axe · ${scheme}`, () => {
    test.use({ colorScheme: scheme, reducedMotion: 'reduce' });

    for (const [name, path] of publicPages) {
      test(`${name} has no WCAG 2.2 AA violations`, async ({ page }) => {
        await page.goto(path);
        await expectNoAxeViolations(page);
      });
    }

    test('signed-in pages have no WCAG 2.2 AA violations', async ({ page }) => {
      await signUp(page);
      await expectNoAxeViolations(page);
      // Validation state: error summary + aria-invalid fields.
      await page.getByRole('button', { name: 'Launch project' }).click();
      await expect(page.getByRole('group', { name: 'There is a problem' })).toBeFocused();
      await expectNoAxeViolations(page);
      // Pledge form, then its error state.
      await page.goto('/project/2');
      await expectNoAxeViolations(page);
      await page.getByLabel('Or enter your own amount').fill('0');
      await page.getByRole('button', { name: 'Back this project' }).click();
      await expect(page.getByRole('group', { name: 'There is a problem' })).toBeFocused();
      await expectNoAxeViolations(page);
      // Your own project, with the delete dialog open.
      const name = await launchProject(page);
      await expectNoAxeViolations(page);
      await page.getByRole('button', { name: `Delete project “${name}”` }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectNoAxeViolations(page);
    });
  });
}

test('login error state is accessible', async ({ page }) => {
  await page.goto('/login');
  const login = page.getByRole('region', { name: 'Log in' });
  await login.getByLabel('Email').fill(DEMO.email);
  await login.getByLabel('Password', { exact: true }).fill('nope-nope-nope');
  await login.getByRole('button', { name: 'Log in' }).click();
  await expect(
    page.getByText('Incorrect email or password, please try again.').first(),
  ).toBeVisible();
  await expectNoAxeViolations(page);
});

test('a populated profile is accessible', async ({ page }) => {
  await logIn(page);
  await expect(page).toHaveURL('/profile');
  await expectNoAxeViolations(page);
});
