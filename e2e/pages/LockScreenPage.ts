import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class LockScreenPage extends BasePage {
  readonly heading: Locator;
  readonly backspaceButton: Locator;
  readonly startOverButton: Locator;
  readonly biometricButton: Locator;
  readonly shakingDots: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.locator('h1');
    this.backspaceButton = page.getByRole('button', { name: 'Backspace' });
    this.startOverButton = page.getByRole('button', { name: 'Start over' });
    this.biometricButton = page.locator(
      'button[title="Unlock with Touch ID"], button[title="Unlock with Fingerprint"]',
    );
    this.shakingDots = page.locator('.nexa-shake');
  }

  digitButton(digit: string): Locator {
    return this.page.getByRole('button', { name: digit, exact: true });
  }

  async enterPinByKeypad(pin: string): Promise<void> {
    for (const digit of pin) {
      await this.digitButton(digit).click();
    }
  }

  async enterPinByKeyboard(pin: string): Promise<void> {
    for (const digit of pin) {
      await this.page.keyboard.press(digit);
    }
  }

  async waitForShakeClear(): Promise<void> {
    await expect(this.shakingDots).toHaveCount(0);
  }

  async expectFirstLaunchScreen(): Promise<void> {
    await expect(this.page.getByRole('heading', { name: 'Welcome to Nexa' })).toBeVisible();
  }

  async expectConfirmPinScreen(): Promise<void> {
    await expect(this.page.getByRole('heading', { name: 'Confirm your PIN' })).toBeVisible();
  }

  async expectUnlockScreen(): Promise<void> {
    await expect(this.page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await expect(
      this.page.getByText('Enter your 6-digit PIN or use fingerprint'),
    ).toBeVisible();
  }

  async setupPinAndUnlock(pin: string): Promise<void> {
    await this.expectFirstLaunchScreen();
    await this.enterPinByKeypad(pin);
    await this.expectConfirmPinScreen();
    await this.enterPinByKeypad(pin);
    await expect(this.page.getByPlaceholder('Search pages...')).toBeVisible();
  }

  async unlockWithPin(pin: string): Promise<void> {
    await this.expectUnlockScreen();
    await this.enterPinByKeypad(pin);
  }
}
