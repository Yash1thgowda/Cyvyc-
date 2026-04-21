import { test, expect } from '@playwright/test';

test.describe('CivicPost Universal Search Engine', () => {
  test('Should mount discovery matrix arrays seamlessly', async ({ page }) => {
    await page.goto('/search');

    // Assure Search Input exists
    const searchInput = page.getByPlaceholder(/Search/i).first();
    await expect(searchInput).toBeVisible();

    // The user either sees trending data or default empty structures
    const defaultTextSearch = page.isVisible('text=Trending Issues') || page.isVisible('text=Recommended');
    if (!defaultTextSearch) {
        // Just expect standard dom mounting
        expect(await page.locator('main').count()).toBeGreaterThan(0);
    }
  });
});
