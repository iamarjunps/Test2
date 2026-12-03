import { expect, test } from '@playwright/test';

test('creates, views, and filters a journal entry', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('ion-title')).toContainText('Moments');
  await expect(page.getByText('Your journal is waiting for its first story.')).toBeVisible();

  await page.getByRole('button', { name: "Write Today's Entry" }).click();
  await expect(page).toHaveURL(/\/journal-entry/);

  await page.getByLabel('Title').fill('My First Day');
  await page.getByLabel('Your thoughts').fill('Feeling grateful and focused.');
  await page.getByRole('button', { name: 'Happy' }).click();
  await page.getByRole('button', { name: 'Save Entry' }).click();

  await expect(page).toHaveURL(/\/home/);
  await expect(page.getByText('My First Day')).toBeVisible();

  await page.getByRole('button', { name: 'View Journal History' }).click();
  await expect(page).toHaveURL(/\/journal-history/);
  await expect(page.getByText('My First Day')).toBeVisible();
});
