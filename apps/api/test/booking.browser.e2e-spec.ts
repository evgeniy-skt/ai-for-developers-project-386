import { createType } from './support/bookings.js';
import { startBrowser } from './support/browser.js';

it('confirms by name in a chosen zone, starts a new booking and opens the copied link', async () => {
  const { page, api } = await startBrowser();
  const id = await createType(api);
  let exposed = false;
  page.on('console', (message) => {
    if (/booking\/manage#|Bearer |Первый гость/.test(message.text()))
      exposed = true;
  });
  await page.context().grantPermissions(['clipboard-write', 'clipboard-read']);
  await page.goto('/booking');
  const item = page.getByRole('button', { name: /Знакомство/ });
  await item.click();
  await page.getByRole('button', { name: 'Выбрать время' }).click();
  await page.getByLabel('Часовой пояс').selectOption('UTC');
  await page.getByRole('button', { name: '07:30', exact: true }).click();
  await page.getByRole('button', { name: 'Ввести контакты' }).click();
  const summary = page.getByText(
    /12 января.*07:30–08:30.*UTC.*Знакомство.*60 мин/,
  );
  await summary.waitFor();
  const name = page.getByLabel('Имя');
  await name.fill('Первый гость');
  const grid = await api.http.get('/api/v1/slots').query({ eventTypeId: id });
  expect(grid.body.data.slots[1].startAt).toBe('2026-01-12T07:30:00.000Z');
  // Playwright navigation errors can include the entire target, including the fragment.
  let step = 'confirmation';
  try {
    await page.getByRole('button', { name: 'Подтвердить запись' }).click();
    await page
      .getByRole('heading', { name: 'Встреча забронирована' })
      .waitFor();
    await summary.waitFor();
    await page.getByText('Первый гость').waitFor();
    await page.getByText('Сохраните ссылку. В письме её не будет.').waitFor();
    await page.getByText(/уведомлений не будет/i).waitFor();
    step = 'copy';
    await page.getByRole('button', { name: 'Копировать' }).click();
    await page.getByText('Ссылка скопирована').waitFor();
    const url = await page.evaluate(async () => {
      const link = document.querySelector<HTMLAnchorElement>(
        'a[href*="/booking/manage#"]',
      );
      if (!link || link.href !== (await navigator.clipboard.readText()))
        return null;
      await navigator.clipboard.writeText('');
      return link.href;
    });
    if (!url) throw new Error();
    const key = new URL(url).hash.slice(1);
    const stored = () =>
      page.evaluate(
        (value) => JSON.stringify(sessionStorage).includes(value),
        key,
      );
    expect(await stored()).toBe(false);
    step = 'restart';
    await page.getByRole('button', { name: 'Новая запись' }).click();
    await item.waitFor();
    step = 'direct link';
    let authorized = false;
    page.on('request', (request) => {
      const target = URL.parse(request.url());
      const auth = request.headers().authorization;
      if (
        target?.pathname === '/api/v1/guest/booking' &&
        auth === `Bearer ${key}`
      ) {
        authorized = true;
      } else if (auth?.includes(key)) exposed = true;
      if (request.url().includes(key) || request.postData()?.includes(key))
        exposed = true;
    });
    await page.goto(url);
    await page.getByRole('heading', { name: 'Ваша встреча' }).waitFor();
    await page.getByText('Первый гость').waitFor();
    await page
      .getByText(/12 января.*10:30–11:30.*Europe\/Moscow.*Знакомство.*60 мин/)
      .waitFor();
    expect(authorized).toBe(true);
    expect(await stored()).toBe(false);
    expect(exposed).toBe(false);
    step = 'invalid link';
    await page.evaluate(() => {
      location.hash = crypto.randomUUID() + crypto.randomUUID().slice(0, 7);
    });
    await page.getByText('Встреча не найдена').waitFor();
    expect(await page.getByText('Первый гость').count()).toBe(0);
    expect(await page.locator('a[href^="/owner"]').count()).toBe(0);
    step = 'oversized fragment';
    await page.goto('/booking/manage#' + 'x'.repeat(20_000));
    await page.getByText('Встреча не найдена').waitFor();
    step = 'missing fragment';
    await page.goto('/booking/manage');
    await page.getByText('Встреча не найдена').waitFor();
  } catch {
    throw new Error(`Guest booking failed: ${step}`);
  }
});
