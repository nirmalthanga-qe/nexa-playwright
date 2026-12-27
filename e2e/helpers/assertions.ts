import { expect, type Page } from '@playwright/test';

export async function expectTheme(page: Page, theme: 'dark' | 'light'): Promise<void> {
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
}

export async function expectCleanConsoleErrors(errors: string[]): Promise<void> {
  expect(
    errors,
    `Unexpected uncaught page errors occurred during test:\n${errors.join('\n')}`,
  ).toEqual([]);
}
