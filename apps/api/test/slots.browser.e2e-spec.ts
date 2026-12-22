import { randomUUID } from 'node:crypto';
import { startBrowser } from './support/browser.js';

it('expires a selected start by server time without polling or advancing the open window', async () => {
  const { page, api } = await startBrowser('2026-01-12T20:59:59.000Z');
  await api.http
    .post('/api/v1/owner/event-types')
    .set('X-Operation-Key', randomUUID())
    .send({
      operationId: randomUUID(),
      firstSentAt: api.now,
      name: 'Знакомство',
      durationMinutes: 45,
    })
    .expect(201);
  await page.clock.install({ time: new Date('2030-01-12T20:00:00Z') });
  await page.clock.pauseAt(new Date('2030-01-12T20:30:00Z'));
  await page.goto('/booking');
  const openGrid = async () => {
    await page.getByRole('button', { name: /Знакомство/ }).click();
    await page.getByRole('button', { name: 'Выбрать время' }).click();
    // Suspense keeps its loading state on a paused browser clock.
    await page.clock.fastForward(1000);
  };
  await openGrid();
  const nine = page.getByRole('button', { name: '09:00', exact: true });
  const next = page.getByRole('button', { name: 'Ввести контакты' });
  const firstDay = page.getByRole('button', { name: /12 января/ });
  const newDay = page.getByRole('button', { name: /26 января/ });
  await nine.click();
  expect(await next.isEnabled()).toBe(true);

  let refreshed = false;
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/v1/slots') refreshed = true;
  });
  await page.clock.fastForward(8 * 60 * 60_000 + 1000);
  expect(await nine.isVisible()).toBe(true);
  await page.clock.fastForward(1000);
  await expect.poll(() => nine.isVisible()).toBe(false);
  expect(await next.isDisabled()).toBe(true);
  expect(await firstDay.isVisible()).toBe(true);
  expect(await newDay.count()).toBe(0);
  expect(refreshed).toBe(false);

  api.setTime('2026-01-13T05:00:01.000Z');
  await page.reload();
  await openGrid();
  await newDay.waitFor();
  expect(await firstDay.count()).toBe(0);
  expect(await nine.isVisible()).toBe(false);
});
