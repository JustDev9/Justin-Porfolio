import {
  expect,
  test as base,
  type ConsoleMessage,
  type Page,
} from '@playwright/test';

type BrowserFailureGuard = {
  failOnBrowserErrors: void;
};

export const test = base.extend<BrowserFailureGuard>({
  failOnBrowserErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      const onConsoleError = (message: ConsoleMessage) => {
        if (message.type() === 'error') {
          errors.push(`console.error: ${message.text()}`);
        }
      };
      const onPageError = (error: Error) => {
        errors.push(`unhandled page error: ${error.message}`);
      };

      page.on('console', onConsoleError);
      page.on('pageerror', onPageError);
      await use();
      page.off('console', onConsoleError);
      page.off('pageerror', onPageError);

      expect(errors, 'Browser console errors or unhandled rejections').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
export type { Page };
