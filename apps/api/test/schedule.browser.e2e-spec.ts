import { startBrowser } from './support/browser.js';

it('reopens the saved week with a break, a day off and new booking settings', async () => {
  const { page } = await startBrowser();
  await page.goto('/owner');
  await page.getByRole('link', { name: 'Расписание' }).click();
  await page.waitForURL('**/owner/schedule');
  const zone = page.getByLabel('Часовой пояс');
  const notice = page.getByLabel(/Минимальное время/);
  expect(await zone.inputValue()).toBe('Europe/Moscow');
  expect(await notice.inputValue()).toBe('60');
  const monday = page.getByRole('group', { name: 'Понедельник' });
  const friday = page.getByRole('group', { name: 'Пятница' });
  const sunday = page.getByRole('group', { name: 'Воскресенье' });
  expect(await monday.getByLabel('Начало 1').inputValue()).toBe('09:00');
  expect(await monday.getByLabel('Конец 1').inputValue()).toBe('18:00');
  await sunday.getByText('Выходной').waitFor();

  await zone.fill('Europe/Berlin');
  await notice.fill('30');
  await monday.getByLabel('Конец 1').fill('12:15');
  await monday.getByRole('button', { name: 'Добавить интервал' }).click();
  await monday.getByLabel('Начало 2').fill('12:14');
  await monday.getByLabel('Конец 2').fill('24:00');
  await friday.getByRole('button', { name: /Удалить интервал/ }).click();
  const save = page.getByRole('button', { name: 'Сохранить расписание' });
  await save.click();
  await monday.getByText(/Интервалы пересекаются/).waitFor();
  await monday.getByLabel('Начало 2').fill('13:17');
  await save.click();
  await page.getByText('Расписание сохранено.').waitFor();
  await page.getByRole('link', { name: 'Типы событий' }).click();
  await page.getByRole('link', { name: 'Расписание' }).click();
  expect(await zone.inputValue()).toBe('Europe/Berlin');
  expect(await notice.inputValue()).toBe('30');
  expect(await monday.getByLabel('Конец 1').inputValue()).toBe('12:15');
  expect(await monday.getByLabel('Начало 2').inputValue()).toBe('13:17');
  expect(await monday.getByLabel('Конец 2').inputValue()).toBe('24:00');
  await friday.getByText('Выходной').waitFor();

  await page.getByRole('link', { name: 'Типы событий' }).click();
  await page.getByLabel('Название').fill('Консультация');
  await page.getByLabel(/Длительность/).fill('45');
  await page.getByRole('button', { name: 'Создать тип' }).click();
  await page
    .getByRole('listitem')
    .filter({ hasText: 'Консультация' })
    .waitFor();
  await page.getByRole('link', { name: 'Каталог гостя' }).click();
  await page.getByRole('button', { name: /Консультация/ }).click();
  const choose = page.getByRole('button', { name: 'Выбрать время' });
  expect(await choose.isVisible()).toBe(true);
  await choose.click();
  expect(await zone.inputValue()).toBe('Europe/Moscow');
  const time = (name: string) =>
    page.getByRole('button', { name, exact: true });
  await time('11:00').waitFor();
  await time('13:30').waitFor();
  expect(await time('14:00').count()).toBe(0);
  await time('15:17').waitFor();
  await page.getByRole('button', { name: /16 января/ }).click();
  await page
    .getByText('На эту дату свободного времени нет. Выберите другой день.')
    .waitFor();
  await page.getByRole('button', { name: /19 января/ }).click();
  await time('15:17').waitFor();
});

it('keeps the draft beside the latest schedule until the owner saves a manual edit', async () => {
  const { page, browser, api, baseURL } = await startBrowser();
  const other = await browser.newPage({ baseURL, timezoneId: 'Europe/Moscow' });
  await other.clock.setFixedTime(new Date(api.now));
  await Promise.all([
    page.goto('/owner/schedule'),
    other.goto('/owner/schedule'),
  ]);
  const zone = page.getByLabel('Часовой пояс');
  const monday = page.getByRole('group', { name: 'Понедельник' });
  const start = monday.getByLabel('Начало 1');
  const save = page.getByRole('button', { name: 'Сохранить расписание' });
  await zone.fill('Europe/Berlin');
  await start.fill('09:17');
  await other.getByLabel(/Минимальное время/).fill('90');
  await other.getByRole('button', { name: 'Сохранить расписание' }).click();
  await other.getByText('Расписание сохранено.').waitFor();

  await save.click();
  const draft = page.getByRole('complementary', { name: 'Ваш черновик' });
  await draft.waitFor();
  await draft.getByText('Europe/Berlin').waitFor();
  await draft.getByText('09:17–18:00').waitFor();
  await draft.getByText('60 мин').waitFor();
  expect(await start.inputValue()).toBe('09:00');
  expect(await zone.inputValue()).toBe('Europe/Moscow');
  expect(await page.getByLabel(/Минимальное время/).inputValue()).toBe('90');
  await start.fill('09:17');
  expect(await draft.isVisible()).toBe(true);
  await save.click();
  await page.getByText('Расписание сохранено.').waitFor();
  expect(await draft.isVisible()).toBe(false);
  await page.reload();
  expect(await start.inputValue()).toBe('09:17');
  expect(await zone.inputValue()).toBe('Europe/Moscow');
  expect(await page.getByLabel(/Минимальное время/).inputValue()).toBe('90');
});
