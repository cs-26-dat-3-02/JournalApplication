import { expect, test } from '@playwright/test';

test('renders the start screen', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Open up App.tsx')).toBeVisible();
});
