import { expect, test } from '@playwright/test';
import { DEMO, launchProject, logIn, signUp } from './helpers';

const toNumber = (s: string) => Number(s.replace(/[^\d]/g, ''));

test.describe('discover', () => {
  test('home lists the seeded campaigns, including the 2022 originals @mobile', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Fundr: Back the ideas you believe in');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Back small ideas.');
    const grid = page.getByRole('list', { name: 'Projects' });
    for (const name of ['Music Near Me', 'The Ultimate Tech Quiz', "Roll 'Em Up", 'Pocket Synth']) {
      await expect(grid.getByRole('link', { name, exact: true })).toBeVisible();
    }
    const card = page.getByRole('article', { name: "Roll 'Em Up" });
    await expect(card).toContainText('of $800');
    await expect(card).toContainText(/\d+ backers/);
  });

  test('search, category, status and sort combine in a shareable URL', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('searchbox', { name: 'Search projects' }).fill('mazes');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page).toHaveURL(/q=mazes/);
    await expect(page.locator('.results-bar').getByRole('status')).toContainText(
      '1 project matching “mazes”',
    );
    await expect(page.getByRole('article')).toHaveCount(1);

    await page.getByRole('link', { name: 'Clear filters' }).click();
    await page
      .getByRole('navigation', { name: 'Categories' })
      .getByRole('link', { name: 'Education' })
      .click();
    await expect(page).toHaveURL(/category=education/);
    await expect(page.getByRole('link', { name: 'Education', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await page
      .getByRole('navigation', { name: 'Campaign status' })
      .getByRole('link', { name: 'Ended' })
      .click();
    await expect(page).toHaveURL(
      /category=education.*status=ended|status=ended.*category=education/,
    );
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(page.getByRole('article', { name: 'Code Club Kits' })).toContainText('Ended');

    // Wait for hydration: the select auto-submits with JavaScript (the Search button covers no-JS).
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.getByLabel('Sort').selectOption('ending');
    await expect(page).toHaveURL(/sort=ending/);
    await expect(page.getByRole('article').first()).toHaveAccessibleName('Type Specimen Zine');
  });

  test('empty results explain themselves and offer a way out', async ({ page }) => {
    await page.goto('/?q=zzzznothing');
    await expect(page.getByText('No projects match those filters.')).toBeVisible();
    await page.locator('.empty').getByRole('link', { name: 'Clear filters' }).click();
    await expect(page).toHaveURL('/');
  });

  test('a project page shows the story, funding facts and backers @mobile', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Music Near Me', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Music Near Me' })).toBeVisible();
    await expect(page).toHaveTitle('Music Near Me · Fundr');
    await expect(page.getByText('A mobile app that will send you notifications')).toBeVisible();
    await expect(page.getByRole('complementary')).toContainText('of $5,000');
    await expect(page.getByRole('heading', { name: /Backers/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Log in to back this project' })).toBeVisible();
  });

  test('ended campaigns take no pledges', async ({ page }) => {
    await signUp(page);
    await page.goto('/?q=Code%20Club');
    await page.getByRole('link', { name: 'Code Club Kits' }).click();
    await expect(page.getByText('This campaign has ended')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Back this project' })).toHaveCount(0);
  });
});

test.describe('accounts', () => {
  test('sign up lands on your profile; log out returns home', async ({ page }) => {
    const { name } = await signUp(page);
    await expect(page.getByRole('status').filter({ hasText: `Welcome, ${name}!` })).toBeVisible();
    await page.getByRole('button', { name: `Log out ${name}` }).click();
    await expect(page.getByText('Logged out')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
  });

  test('sign-up validation lists every problem and keeps focus on the summary', async ({
    page,
  }) => {
    await page.goto('/login');
    const form = page.getByRole('region', { name: 'Sign up' });
    await form.getByLabel('Your email').fill('not-an-email');
    await form.getByRole('button', { name: 'Sign up' }).click();
    const summary = page.getByRole('group', { name: 'There is a problem' });
    await expect(summary).toBeFocused();
    await expect(summary).toContainText('Name is required.');
    await expect(summary).toContainText('Enter an email address like name@example.com.');
    await expect(summary).toContainText('Password must be at least 8 characters.');
    await summary.getByRole('link', { name: 'Name is required.' }).click();
    await expect(form.getByLabel('Your name')).toBeFocused();
  });

  test('duplicate emails are refused', async ({ page }) => {
    await page.goto('/login');
    const form = page.getByRole('region', { name: 'Sign up' });
    await form.getByLabel('Your name').fill('Copycat');
    await form.getByLabel('Your email').fill('SAL@example.com');
    await form.getByLabel('New password', { exact: true }).fill('password12345');
    await form.getByRole('button', { name: 'Sign up' }).click();
    await expect(
      page.getByText('An account with that email already exists.').first(),
    ).toBeVisible();
  });

  test('wrong password shows a generic error', async ({ page }) => {
    await logIn(page, DEMO.email, 'nope-nope-nope');
    await expect(
      page.getByText('Incorrect email or password, please try again.').first(),
    ).toBeVisible();
  });

  test('the profile page requires login and comes back after it', async ({ page }) => {
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login\?redirectTo=%2Fprofile/);
    await logIn(page);
    await expect(page).toHaveURL('/profile');
    await expect(page.getByRole('heading', { level: 1, name: `Hi, ${DEMO.name}` })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Music Near Me' })).toBeVisible();
  });
});

test.describe('pledging (simulated)', () => {
  test('log in from a project, pledge a preset amount with a message, see it instantly', async ({
    page,
  }) => {
    await page.goto('/?q=Pocket');
    await page.getByRole('link', { name: 'Pocket Synth' }).click();
    const before = await page
      .getByRole('complementary')
      .locator('.funding-facts__raised strong')
      .innerText();
    await page.getByRole('link', { name: 'Log in to back this project' }).click();
    const form = page.getByRole('region', { name: 'Log in' });
    await form.getByLabel('Email').fill(DEMO.email);
    await form.getByLabel('Password', { exact: true }).fill(DEMO.password);
    await form.getByRole('button', { name: 'Log in' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Pocket Synth' })).toBeVisible();

    await page.getByRole('radio', { name: '$50' }).check();
    const message = `From the e2e suite with love ${Date.now()}`;
    await page.getByLabel('Message to the creator').fill(message);
    await page.getByRole('button', { name: 'Back this project' }).click();
    await expect(page.getByText('Thank you for backing this!')).toBeVisible();
    await expect(page.getByText('You pledged $50.')).toBeVisible();
    const backers = page.getByRole('region', { name: /Backers/ });
    await expect(backers.getByText(message)).toBeVisible();
    const after = await page
      .getByRole('complementary')
      .locator('.funding-facts__raised strong')
      .innerText();
    expect(toNumber(after) - toNumber(before)).toBeGreaterThanOrEqual(50);

    await page.goto('/profile');
    await expect(page.getByRole('region', { name: 'Projects you’ve backed' })).toContainText(
      'Pocket Synth',
    );
  });

  test('a custom amount overrides the preset, and bad amounts are explained', async ({ page }) => {
    await signUp(page);
    await page.goto('/?q=Seedbank');
    await page.getByRole('link', { name: 'Seedbank Library' }).click();
    const amount = page.getByLabel('Or enter your own amount');
    await amount.fill('99999');
    await page.getByRole('button', { name: 'Back this project' }).click();
    await expect(page.getByRole('group', { name: 'There is a problem' })).toContainText(
      'Pledge must be $10,000 or less.',
    );
    await expect(amount).toHaveAttribute('aria-invalid', 'true');
    await amount.fill('$1,234');
    await page.getByRole('button', { name: 'Back this project' }).click();
    await expect(page.getByText('You pledged $1,234.')).toBeVisible();
  });

  test('creators can’t back their own project, and can delete it', async ({ page }) => {
    await signUp(page);
    const name = await launchProject(page);
    await expect(page.getByText('Your project is live!')).toBeVisible();
    await expect(page.getByText('This is your project.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Back this project' })).toHaveCount(0);
    await expect(page.getByRole('complementary')).toContainText('0% funded');
    await expect(page.getByRole('complementary')).toContainText('30 days left');

    await page.getByRole('button', { name: `Delete project “${name}”` }).click();
    const dialog = page.getByRole('dialog', { name: `Delete “${name}”?` });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Keep it' }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: `Delete project “${name}”` }).click();
    await dialog.getByRole('button', { name: 'Yes, delete' }).click();
    await expect(page).toHaveURL('/profile');
    await expect(page.getByText('Project deleted')).toBeVisible();
    await expect(page.getByRole('link', { name })).toHaveCount(0);
  });

  test('launch form validates and keeps what you typed', async ({ page }) => {
    await signUp(page);
    const form = page.getByRole('region', { name: 'Start a project' });
    await form.getByLabel('Project name').fill('Half finished');
    await form.getByLabel('Funding goal').fill('12.50');
    await form.getByRole('button', { name: 'Launch project' }).click();
    const summary = page.getByRole('group', { name: 'There is a problem' });
    await expect(summary).toBeFocused();
    await expect(summary).toContainText('Tagline is required.');
    await expect(summary).toContainText('Choose a category.');
    await expect(summary).toContainText('Funding goal must be a whole number of dollars.');
    await expect(form.getByLabel('Project name')).toHaveValue('Half finished');
    await expect(form.getByLabel('Funding goal')).toHaveValue('12.50');
  });
});

test.describe('platform', () => {
  test('theme switch is a keyboard-operable radio group that persists', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const group = page.getByRole('group', { name: 'Colour theme' });
    const saved = page.waitForResponse((r) => r.url().includes('/theme') && r.ok());
    await group.getByRole('radio', { name: 'Dark' }).check();
    await saved;
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await group.getByRole('radio', { name: 'Dark' }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'dark');
  });

  test('JSON API and health check', async ({ request }) => {
    const list = await request.get('/api/projects?category=games');
    expect(list.ok()).toBe(true);
    const body = (await list.json()) as { count: number; projects: { name: string }[] };
    expect(body.projects.map((p) => p.name)).toContain("Roll 'Em Up");
    const one = await request.get('/api/projects/1');
    expect(((await one.json()) as { project: { name: string } }).project.name).toBe(
      'Music Near Me',
    );
    expect((await request.get('/api/projects/99999')).status()).toBe(404);
    const health = await request.get('/healthz');
    expect(await health.json()).toEqual({ ok: true, database: 'demo' });
  });

  test('unknown pages and projects 404 with a way back', async ({ page }) => {
    const response = await page.goto('/project/99999');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: 'Project not found' })).toBeVisible();
    await page.getByRole('link', { name: 'Browse projects' }).click();
    await expect(page).toHaveURL('/');
    expect((await page.goto('/nope'))?.status()).toBe(404);
  });

  test('security headers are set', async ({ request }) => {
    const response = await request.get('/');
    expect(response.headers()['x-content-type-options']).toBe('nosniff');
    expect(response.headers()['x-frame-options']).toBe('DENY');
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('sign up and pledge with plain HTML forms', async ({ page }) => {
    await signUp(page, 'No JS Backer');
    await page.goto('/?q=Night%20Market');
    await page.getByRole('link', { name: 'Night Market Map' }).click();
    await page.getByRole('radio', { name: '$25', exact: true }).check();
    await page.getByRole('button', { name: 'Back this project' }).click();
    await expect(page.getByText('You pledged $25.')).toBeVisible();
    await expect(page.getByRole('region', { name: /Backers/ })).toContainText('No JS Backer');
  });
});
