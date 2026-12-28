import { expect, test } from '@playwright/test';

test('sign-in page renders and links to sign-up', async ({ page }) => {
    await page.goto('/sign-in');

    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await page.getByRole('link', { name: 'Create an account' }).click();

    await expect(page).toHaveURL(/\/sign-up$/);
    await expect(page.getByRole('heading', { name: 'Sign Up & Personalize' })).toBeVisible();
});

test('sign-up page shows the account creation action', async ({ page }) => {
    await page.goto('/sign-up');

    await expect(page.getByRole('heading', { name: 'Sign Up & Personalize' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start Your Investing Journey' })).toBeVisible();
});

test('signed-out visitors are redirected from the watchlist', async ({ page }) => {
    await page.goto('/watchlist');

    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});

test('Inngest route responds without dispatching an event', async ({ request }) => {
    const response = await request.get('/api/inngest');

    expect(response.ok()).toBeTruthy();
});