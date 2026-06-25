import { test, expect } from '@playwright/test';

test('should load login page successfully', async ({ page }) => {
  await page.goto('/login');
  
  // Verify that the login form heading exists and displays welcome message
  const heading = page.locator('h1');
  await expect(heading).toBeVisible();
  await expect(heading).toContainText('Welcome back');

  // Verify that core form elements exist
  const emailInput = page.locator('input[type="email"]');
  const passwordInput = page.locator('input[type="password"]');
  const submitButton = page.locator('button[type="submit"]');

  await expect(emailInput).toBeVisible();
  await expect(passwordInput).toBeVisible();
  await expect(submitButton).toBeVisible();
});
