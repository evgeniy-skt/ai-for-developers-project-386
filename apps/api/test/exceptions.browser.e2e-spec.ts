import { startBrowser } from './support/browser.js';

it.each(['save', 'change month'])(
  'keeps the draft and latest affected dates separate on conflict: %s',
  async (action) => {
    const { page, browser, baseURL, api } = await startBrowser();
    const other = await browser.newPage({ baseURL });
    await other.clock.setFixedTime(new Date(api.now));
    const save = page.getByRole('button', { name: 'Сохранить расписание' });
    await page.goto('/owner/schedule');
    await page.getByLabel('Дата исключения').fill('2026-01-13');
    await page.getByRole('button', { name: 'Добавить исключение' }).click();
    await save.click();
    await page.getByText('Расписание сохранено.').waitFor();
    await other.goto('/owner/schedule');
    await page
      .getByRole('button', { name: /Удалить исключение 13 января/ })
      .click();
    const day = other.getByRole('group', { name: /13 января/ });
    await day.getByRole('button', { name: 'Добавить интервал' }).click();
    await day.getByLabel('Начало 1').fill('10:07');
    await day.getByLabel('Конец 1').fill('11:07');
    await other.getByLabel('Дата исключения').fill('2026-01-14');
    await other.getByRole('button', { name: 'Добавить исключение' }).click();
    await other.getByLabel(/Минимальное время/).fill('90');
    await other.getByRole('button', { name: 'Сохранить расписание' }).click();
    await other.getByText('Расписание сохранено.').waitFor();

    const month = page.getByLabel('Месяц исключений');
    if (action === 'save') await save.click();
    else await month.fill('2026-02');
    const draft = page.getByRole('complementary', { name: 'Ваш черновик' });
    await draft.waitFor();
    expect(await draft.innerText()).toContain('13 января 2026 г.');
    expect(await draft.innerText()).toContain('Удалить исключение');
    await page.getByText('Сейчас: 10:07–11:07').waitFor();
    expect(await save.isDisabled()).toBe(true);
    expect(await page.getByLabel(/Минимальное время/).inputValue()).toBe('90');
    if (action === 'change month') {
      expect(await month.inputValue()).toBe('2026-02');
      await month.fill('2026-01');
    }
    const current = page.getByRole('group', { name: /13 января/ });
    expect(await current.getByLabel('Начало 1').inputValue()).toBe('10:07');
    await page.getByRole('group', { name: /14 января/ }).waitFor();
    await current.getByLabel('Начало 1').fill('10:17');
    await save.click();
    await page.getByText('Расписание сохранено.').waitFor();
    expect(await draft.isVisible()).toBe(false);
    await page.reload();
    expect(await current.getByLabel('Начало 1').inputValue()).toBe('10:17');
  },
);

it('closes a date, replaces hours and restores weekly slots for the guest', async () => {
  const { page } = await startBrowser();
  await page.goto('/owner');
  await page.getByLabel('Название').fill('Консультация');
  await page.getByLabel(/Длительность/).fill('30');
  await page.getByRole('button', { name: 'Создать тип' }).click();
  await page
    .getByRole('listitem')
    .filter({ hasText: 'Консультация' })
    .waitFor();
  await page.getByRole('link', { name: 'Расписание' }).click();
  const date = page.getByLabel('Дата исключения');
  const add = page.getByRole('button', { name: 'Добавить исключение' });
  for (const day of ['2026-01-13', '2026-01-14']) {
    await date.fill(day);
    await add.click();
  }
  const special = page.getByRole('group', { name: '14 января 2026 г.' });
  await special.getByRole('button', { name: 'Добавить интервал' }).click();
  await special.getByLabel('Начало 1').fill('19:17');
  await special.getByLabel('Конец 1').fill('20:17');
  const save = async () => {
    await page.getByRole('button', { name: 'Сохранить расписание' }).click();
    await page.getByText('Расписание сохранено.').waitFor();
    await page.getByRole('link', { name: 'Каталог гостя' }).click();
    await page.getByRole('button', { name: /Консультация/ }).click();
    await page.getByRole('button', { name: 'Выбрать время' }).click();
  };
  await save();
  const time = (name: string) =>
    page.getByRole('button', { name, exact: true });
  await page.getByRole('button', { name: /13 января/ }).click();
  await page.getByText(/На эту дату свободного времени нет/).waitFor();
  await page.getByRole('button', { name: /14 января/ }).click();
  await time('19:17').waitFor();
  await time('19:47').waitFor();
  expect(await time('09:00').count()).toBe(0);

  await page.goto('/owner/schedule');
  expect(await special.getByLabel('Начало 1').inputValue()).toBe('19:17');
  for (const day of [13, 14]) {
    await page
      .getByRole('button', { name: `Удалить исключение ${day} января` })
      .click();
  }
  await save();
  for (const day of [13, 14]) {
    await page
      .getByRole('button', { name: new RegExp(`${day} января`) })
      .click();
    await time('09:00').waitFor();
    expect(await time('19:17').count()).toBe(0);
  }
});
