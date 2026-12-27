import { E2E_CONFIG } from '../config/env';
import { expect, test } from '../fixtures/pages.fixture';
import { expectTheme } from '../helpers/assertions';

test.describe('Settings Page', { tag: ['@settings', '@pages', '@regression'] }, () => {
  test(
    'switches Dark/Light appearance and navigates to Archive, Trash, and Sync from Settings',
    { tag: ['@smoke'] },
    async ({ unlockedWindow, homePage, settingsPage, syncModal, archivePage, trashPage }) => {
      await homePage.openSettings();
      await settingsPage.expectVisible();

      // Appearance toggle
      await settingsPage.selectAppearance('light');
      await expectTheme(unlockedWindow, 'light');
      await settingsPage.selectAppearance('dark');
      await expectTheme(unlockedWindow, 'dark');

      // Sync modal from Settings
      await settingsPage.configureSyncButton.click();
      await syncModal.expectVisible();
      await syncModal.close();

      // Backup shortcut -> Archive
      await settingsPage.openArchiveFromBackup();
      await archivePage.expectVisible();
      await archivePage.goHome();

      // Backup shortcut -> Trash
      await homePage.openSettings();
      await settingsPage.openTrashFromBackup();
      await trashPage.expectVisible();
      await trashPage.goHome();

      // About section visible
      await homePage.openSettings();
      await expect(unlockedWindow.getByText('Version 1.0.0 · Local-first Workspace')).toBeVisible();
    },
  );

  test(
    'validates PIN update edge cases, changes PIN, locks, rejects old PIN, and unlocks with new PIN',
    { tag: ['@smoke'] },
    async ({ unlockedWindow, homePage, settingsPage, lockPage }) => {
      await homePage.openSettings();
      await settingsPage.expectVisible();

      // 1. Reject non-6-digit PIN
      await settingsPage.submitPinChange(E2E_CONFIG.defaultPin, '123', '123');
      await expect(unlockedWindow.getByText('New PIN must be exactly 6 digits.')).toBeVisible();

      // 2. Reject mismatched confirmation PIN
      await settingsPage.submitPinChange(
        E2E_CONFIG.defaultPin,
        E2E_CONFIG.alternatePin,
        '999999',
      );
      await expect(
        unlockedWindow.getByText('New PIN and confirmation do not match.'),
      ).toBeVisible();

      // 3. Reject incorrect current PIN
      await settingsPage.submitPinChange(
        E2E_CONFIG.invalidPin,
        E2E_CONFIG.alternatePin,
        E2E_CONFIG.alternatePin,
      );
      await expect(unlockedWindow.getByText('Current PIN is incorrect.')).toBeVisible();

      // 4. Valid PIN update
      await settingsPage.submitPinChange(
        E2E_CONFIG.defaultPin,
        E2E_CONFIG.alternatePin,
        E2E_CONFIG.alternatePin,
      );
      await expect(unlockedWindow.getByText('6-digit PIN updated successfully.')).toBeVisible();

      // 5. Lock Now -> old PIN rejected -> new PIN unlocks directly back to Settings
      await settingsPage.lockNowButton.click();
      await lockPage.expectUnlockScreen();

      await lockPage.enterPinByKeypad(E2E_CONFIG.defaultPin);
      await expect(unlockedWindow.getByText('Incorrect PIN')).toBeVisible();
      await lockPage.waitForShakeClear();

      await lockPage.enterPinByKeypad(E2E_CONFIG.alternatePin);
      await settingsPage.expectVisible();
    },
  );
});
