import { expect, test } from '@playwright/test';

test('sends a chat message and renders the streamed reply', async ({ page }) => {
  await page.route('**/api/chat', async (route) => {
    const request = route.request();
    expect(request.method()).toBe('POST');
    expect(await request.postDataJSON()).toEqual({
      messages: [{ role: 'user', content: 'Say hi' }],
    });

    await route.fulfill({
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache, no-store',
      },
      body: 'Hi there',
    });
  });

  await page.goto('/');
  await page.getByLabel('Message input').fill('Say hi');
  await page.getByRole('button', { name: 'Send message' }).click();

  await expect(page.getByText('Say hi')).toBeVisible();
  await expect(page.getByText('Hi there')).toBeVisible();
});
