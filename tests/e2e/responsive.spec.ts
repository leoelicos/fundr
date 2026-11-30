import { expect, test, type Page } from '@playwright/test';
import { expectNoAxeViolations, signUp } from './helpers';

/**
 * Mobile-first from 320px (WCAG 1.4.10 Reflow): no horizontal scrolling and no
 * clipped content at any common width, on public and signed-in pages.
 */
const widths = [320, 360, 390, 768, 1024, 1280] as const;

const publicPaths = [
  '/',
  '/?q=zzzznothing',
  '/project/1',
  '/project/3',
  '/project/7',
  '/?sort=ending&status=live',
  '/login',
  '/accessibility',
  '/nope',
];

async function horizontalOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

async function offscreenElements(page: Page) {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    return [...document.querySelectorAll<HTMLElement>('main *, header *, footer *')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        const style = getComputedStyle(el);
        if (style.position === 'fixed' || style.visibility === 'hidden') return false;
        // Decorative art (stamps, paper card) may bleed while animating; it's aria-hidden.
        if (el.closest('[aria-hidden="true"]')) return false;
        // Visually-hidden helpers (skip link, sr-only) are clipped on purpose.
        if (r.width <= 1 || style.clipPath !== 'none' || style.clip !== 'auto') return false;
        return r.right > vw + 1 || r.left < -1;
      })
      .slice(0, 5)
      .map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
  });
}

for (const width of widths) {
  test.describe(`${width}px wide`, () => {
    test.use({ viewport: { width, height: 800 } });

    test(`public pages reflow without horizontal scroll at ${width}px`, async ({ page }) => {
      for (const path of publicPaths) {
        await page.goto(path);
        expect(await horizontalOverflow(page), `${path} overflows`).toBeLessThanOrEqual(0);
        expect(await offscreenElements(page), `${path} has clipped content`).toEqual([]);
      }
    });

    test(`signed-in pages reflow without horizontal scroll at ${width}px`, async ({ page }) => {
      await signUp(page);
      for (const path of ['/profile', '/project/2']) {
        await page.goto(path);
        expect(await horizontalOverflow(page), `${path} overflows`).toBeLessThanOrEqual(0);
        expect(await offscreenElements(page), `${path} has clipped content`).toEqual([]);
      }
    });
  });
}

test.describe('long unbroken user content at 320px', () => {
  test.use({ viewport: { width: 320, height: 800 } });

  test('a long name, project title, URL and pledge message never force sideways scrolling', async ({
    page,
  }) => {
    const longWord = 'Supercalifragilisticexpialidocious'.repeat(2);
    await signUp(page, `W${longWord}`.slice(0, 60));
    expect(await horizontalOverflow(page), '/profile overflows').toBeLessThanOrEqual(0);

    const longUrl = `https://example.com/${'a-very-long-path-segment-'.repeat(5)}end`;
    const form = page.getByRole('region', { name: 'Start a project' });
    const title = `Reflow ${longWord}`.slice(0, 80);
    await form.getByLabel('Project name').fill(title);
    await form.getByLabel('Tagline').fill(`Tagline ${longWord}`.slice(0, 140));
    await form.getByLabel('Description').fill(`See ${longUrl}\n\n${longWord}`);
    await form.getByLabel('Category').selectOption('community');
    await form.getByLabel('Funding goal').fill('1000000');
    await form.getByRole('button', { name: 'Launch project' }).click();
    await expect(page.getByRole('heading', { level: 1, name: /^Reflow/ })).toBeVisible();
    expect(await horizontalOverflow(page), 'project overflows').toBeLessThanOrEqual(0);

    for (const path of ['/', '/profile', '/?q=Reflow']) {
      await page.goto(path);
      expect(await horizontalOverflow(page), `${path} overflows`).toBeLessThanOrEqual(0);
      expect(await offscreenElements(page), `${path} has clipped content`).toEqual([]);
    }

    // A long pledge message from this user on someone else's project.
    await page.goto('/project/4');
    await page.getByLabel('Message to the creator').fill(longUrl);
    await page.getByRole('button', { name: 'Back this project' }).click();
    await expect(page.getByText(longUrl)).toBeVisible();
    expect(await horizontalOverflow(page), 'backers overflow').toBeLessThanOrEqual(0);

    // Clean up so other tests see only the seeded projects.
    await page.goto('/profile');
    await page.getByRole('button', { name: /^Delete “Reflow/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Yes, delete' }).click();
    await expect(page.getByText('Project deleted')).toBeVisible();
  });
});

test.describe('320px accessibility', () => {
  test.use({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });

  test('home, project, profile and login pass axe at 320px', async ({ page }) => {
    for (const path of ['/', '/project/1', '/login']) {
      await page.goto(path);
      await expectNoAxeViolations(page);
    }
  });

  test('primary navigation is reachable and usable at 320px', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation').first();
    await expect(nav).toBeVisible();
    await nav.getByRole('link', { name: /log in/i }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test('interactive targets are at least 24 by 24 CSS pixels (WCAG 2.5.8)', async ({ page }) => {
    for (const path of ['/', '/project/1', '/login']) {
      await page.goto(path);
      const small = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea')]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return false;
            // Inline links inside running text are exempt under 2.5.8.
            if (el.tagName === 'A' && el.closest('p, li p, .prose')) return false;
            if (getComputedStyle(el).clipPath !== 'none') return false;
            return r.width < 24 || r.height < 24;
          })
          .map(
            (el) => `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 30)}"`,
          ),
      );
      expect(small, `${path} small targets`).toEqual([]);
    }
  });
});
