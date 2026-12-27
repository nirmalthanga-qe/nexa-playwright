import { E2E_CONFIG } from '../config/env';
import { expect, test } from '../fixtures/pages.fixture';
import { HomePage } from '../pages/HomePage';

test.describe('Welcome & PIN Lock Screen', { tag: ['@lock', '@regression'] }, () => {
  test(
    'creates a 6-digit PIN via keypad on first launch and unlocks to Home',
    { tag: ['@smoke'] },
    async ({ window, lockPage }) => {
      await lockPage.setupPinAndUnlock(E2E_CONFIG.defaultPin);
      const home = new HomePage(window);
      await home.expectVisible();
    },
  );

  test('supports keyboard digit entry, backspace, and Start over during setup', async ({
    window,
    lockPage,
  }) => {
    await lockPage.expectFirstLaunchScreen();
    await lockPage.enterPinByKeyboard('12349');
    await lockPage.backspaceButton.click();
    await lockPage.enterPinByKeyboard('56');

    await lockPage.expectConfirmPinScreen();
    await lockPage.startOverButton.click();
    await lockPage.expectFirstLaunchScreen();

    await lockPage.enterPinByKeyboard(E2E_CONFIG.defaultPin);
    await lockPage.expectConfirmPinScreen();
    await lockPage.enterPinByKeyboard(E2E_CONFIG.defaultPin);

    const home = new HomePage(window);
    await home.expectVisible();
  });

  test('shows error and resets to create step when confirmation PIN does not match', async ({
    window,
    lockPage,
  }) => {
    await lockPage.expectFirstLaunchScreen();
    await lockPage.enterPinByKeypad('111111');
    await lockPage.expectConfirmPinScreen();

    await lockPage.enterPinByKeypad('222222');
    await expect(window.getByText('PINs do not match. Try again.')).toBeVisible();
    await lockPage.expectFirstLaunchScreen();
  });

  test(
    'locks workspace, rejects invalid PIN, and unlocks after shake animation clears',
    { tag: ['@smoke'] },
    async ({ unlockedWindow, homePage, lockPage }) => {
      await homePage.lockWorkspace();
      await lockPage.expectUnlockScreen();

      await lockPage.enterPinByKeypad(E2E_CONFIG.invalidPin);
      await expect(unlockedWindow.getByText('Incorrect PIN')).toBeVisible();
      await lockPage.waitForShakeClear();

      await lockPage.enterPinByKeypad(E2E_CONFIG.defaultPin);
      await homePage.expectVisible();
    },
  );
});
