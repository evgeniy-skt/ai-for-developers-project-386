# Участие в разработке

## Подготовка окружения

Нужны Git и [mise](https://mise.jdx.dev/getting-started.html). Node.js, hk, pitchfork и npm-зависимости устанавливаются через проект.

```bash
git clone https://github.com/evgeniy-skt/ai-for-developers-project-386.git
cd ai-for-developers-project-386
mise trust
mise install
```

`mise install` запускает хук `postinstall`, который выполняет `npm ci` и `hk install --mise`. Для установки строго по `mise.lock` используйте:

```bash
mise install --locked
```

Используйте `mise`, а не системный Node.js. Точные версии инструментов находятся в `mise.toml` и `mise.lock`.

## Локальный запуск

Запустить оба приложения:

```bash
mise daemons start
```

Запустить одно приложение:

```bash
mise daemons start api
mise daemons start web
```

Адреса:

- фронтенд: http://localhost:5173;
- API: http://localhost:3100/health.

Управление серверами:

```bash
mise daemons status
mise daemons logs api
mise daemons logs web
mise daemons restart
mise daemons stop
```

Mise передаёт API переменную `PORT=3100`. При прямом запуске Nest без mise используется порт `3000`, поэтому для разработки используйте daemons.

## Структура и workspace

- `apps/api` — NestJS, workspace `@calendar/api`;
- `apps/web` — React + Vite, workspace `@calendar/web`.

Точки входа API — `apps/api/src/main.ts` и `AppModule`. Точки входа фронтенда — `apps/web/src/main.tsx` и `App.tsx`.

Устанавливайте npm-зависимости из корня репозитория. В проекте один общий `package-lock.json`; отдельные lockfile внутри приложений не нужны.

## Проверки

Основная команда:

```bash
mise run check
```

Она последовательно запускает `lint → typecheck → test`. GitHub Actions вызывает её на каждый push.

Отдельные задачи:

```bash
mise run lint
mise run typecheck
mise run test
mise run build
```

Сборка не входит в `check` и запускается отдельно.

Корневой `npm test` последовательно запускает API smoke-тест из `apps/api/test/*.e2e-spec.ts` и компонентные тесты фронтенда. Он не запускает production-сборку. Новые наборы тестов подключайте к `mise run check`, чтобы они автоматически попали в CI.

Проверка одного workspace:

```bash
npm run lint --workspace @calendar/web
npm run typecheck --workspace @calendar/api
npm run build --workspace @calendar/web
```

Запуск одного API e2e-файла:

```bash
npm run test:e2e --workspace @calendar/api -- test/app.e2e-spec.ts
```

Фильтрация по имени теста:

```bash
npm run test:e2e --workspace @calendar/api -- test/app.e2e-spec.ts -t "/health (GET)"
```

## Работа с фреймворками

API использует ESM. Относительные TypeScript-импорты заканчиваются на `.js`, тесты используют Vitest и `vi`, а вместо `__dirname` применяется `import.meta.dirname`. Дополнительные правила находятся в `apps/api/AGENTS.md`.

Фронтенд использует TypeScript 7. Параметр `baseUrl` удалён из TypeScript 7, поэтому алиас `@/*` задаётся только через `paths`. В `apps/web/vite.config.ts` используется `import.meta.dirname`.

Добавляйте компоненты shadcn/ui из корня репозитория:

```bash
mise exec -- npx shadcn@latest add <component> -c apps/web
```

Конфигурация находится в `apps/web/components.json`.

## Обновление инструментов

После изменения версий в `mise.toml` обновите записи для Linux CI и macOS:

```bash
mise lock --platform linux-x64,macos-arm64
```

Проверьте установку по обновлённому lockfile:

```bash
mise install --locked
```

## Коммиты и pull request

Используем [Conventional Commits](https://www.conventionalcommits.org/ru/):

```text
feat(api): add booking endpoint
fix(web): correct calendar rendering
chore(ci): update checks
```

`hk` запускает линтер перед коммитом, `mise run check` перед push и проверку формата сообщения коммита.

Не изменяйте и не удаляйте `.github/workflows/hexlet-check.yml`: этот файл управляется Хекслетом. Проектные проверки находятся в `.github/workflows/ci.yml`.
