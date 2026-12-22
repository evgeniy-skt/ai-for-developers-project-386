import { startBrowser } from './support/browser.js';

it('creates an event type as the owner and selects it in the guest catalog', async () => {
  const { page } = await startBrowser();
  await page.goto('/booking');
  await page.getByText('Запись пока недоступна').waitFor();
  await page.getByRole('link', { name: 'Вернуться на главную' }).click();
  await page.getByRole('link', { name: 'Раздел владельца' }).click();
  await page.waitForURL('**/owner/event-types');
  await page.getByText(/Все участники видят контакты/).waitFor();
  await page.getByText(/guest@example\.com/).waitFor();
  const name = page.getByLabel('Название');
  const description = page.getByLabel(/Описание/);
  const duration = page.getByLabel(/Длительность/);
  expect(await duration.inputValue()).toBe('');
  await name.fill('Знакомство');
  await description.fill('Поговорим о целях');
  await duration.fill('4');
  const submit = page.getByRole('button', { name: 'Создать тип' });
  await submit.click();
  await page
    .getByRole('alert')
    .filter({ hasText: /от 5 до 480/ })
    .waitFor();
  expect(await name.inputValue()).toBe('Знакомство');
  expect(await description.inputValue()).toBe('Поговорим о целях');
  expect(await duration.inputValue()).toBe('4');
  await duration.fill('45');
  await submit.click();
  const ownerItem = page
    .getByRole('listitem')
    .filter({ hasText: 'Знакомство' });
  await ownerItem.waitFor();
  await page.reload();
  await ownerItem.getByText('45 мин').waitFor();
  await ownerItem.getByText('Поговорим о целях').waitFor();

  await page.goto('/');
  await page.getByRole('link', { name: 'Забронировать слот' }).first().click();
  const item = page.getByRole('button', {
    name: /Знакомство.*Поговорим о целях.*45 мин/,
  });
  await item.click();
  expect(await item.getAttribute('aria-pressed')).toBe('true');
  await page.reload();
  await item.waitFor();
  await item.click();
  await page.getByRole('button', { name: 'Выбрать время' }).click();
  const zone = page.getByLabel('Часовой пояс');
  await zone.selectOption('UTC');
  await page.getByRole('button', { name: /13 января/ }).click();
  const slot = page.getByRole('button', { name: '06:30', exact: true });
  await slot.click();
  expect(await slot.getAttribute('aria-pressed')).toBe('true');
  await zone.selectOption('America/Los_Angeles');
  const local = page.getByRole('button', { name: '22:30', exact: true });
  expect(await local.getAttribute('aria-pressed')).toBe('true');
  await page.getByRole('button', { name: 'Ввести контакты' }).click();
  await page.getByRole('heading', { name: 'Как к вам обращаться?' }).waitFor();
  await page
    .getByText(
      /12 января.*22:30–23:15.*America\/Los_Angeles.*Знакомство.*45 мин/,
    )
    .waitFor();
});
