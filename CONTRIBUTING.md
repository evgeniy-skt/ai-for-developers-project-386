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

Внутри `.worktrees/` mise видит и настройки родительской папки. Из корня рабочей копии используйте `MISE_CEILING_PATHS="${PWD%/*}" mise install --locked`, чтобы установить зависимости только для неё.

## Локальный запуск

Используйте только вымышленные данные. Любой посетитель может открыть раздел владельца. Для тестов достаточно Docker и Google Chrome. Пропустите локальную настройку и запустите `mise run check`.

Для разработки нужна отдельная PostgreSQL. Пример для новой рабочей папки без `.env` и свободного порта `5432`:

```bash
(
  set -eC
  umask 077
  test ! -e .env
  password=$(openssl rand -hex 32)
  POSTGRES_PASSWORD="$password" docker run -d --name calendar-postgres \
    -p 127.0.0.1:5432:5432 -e POSTGRES_PASSWORD postgres:17-alpine
  cat > .env <<EOF
DATABASE_URL=postgresql://postgres:${password}@127.0.0.1:5432/postgres
WEB_ORIGIN=http://127.0.0.1:5173
OWNER_EMAIL=owner@example.com
MAIL_MODE=simulator
EOF
)
```

Файл `.env` в корне исключён из Git. После остановки контейнера используйте `docker start calendar-postgres`. Перед первым запуском и после добавления миграций примените SQL из `apps/api/migrations/`:

```bash
mise exec -- npm run migrate -w @calendar/api
mise daemons start
```

Запустить одно приложение:

```bash
mise daemons start api
mise daemons start web
```

Адреса:

- каталог: http://127.0.0.1:5173/booking;
- типы событий: http://127.0.0.1:5173/owner/event-types;
- API: http://127.0.0.1:3100/health.

Управление серверами:

```bash
mise daemons status
mise daemons logs api
mise daemons logs web
mise daemons restart
mise daemons stop
```

Mise передаёт API `PORT=3100`. При запуске сервер проверяет порт, `DATABASE_URL`, `WEB_ORIGIN`, `OWNER_EMAIL` и подключение к календарю. Режим почты по умолчанию — `simulator`.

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

`mise run test` запускает проверки HTTP и браузера из `apps/api/test/*.e2e-spec.ts`, затем компонентные тесты фронтенда. Vitest запускает временный контейнер `postgres:17-alpine`, создаёт отдельную базу для каждого сценария и применяет миграции. Playwright открывает Chrome с настоящими Vite и Nest на свободных локальных портах. Запуск из разных рабочих папок независим.

Проверка одного workspace:

```bash
npm run lint --workspace @calendar/web
npm run typecheck --workspace @calendar/api
npm run build --workspace @calendar/web
```

Запуск одного API e2e-файла:

```bash
mise exec -- npm run test:e2e --workspace @calendar/api -- test/app.e2e-spec.ts
mise exec -- npm run test:e2e --workspace @calendar/api -- test/owner.browser.e2e-spec.ts
```

Фильтрация по имени теста:

```bash
mise exec -- npm run test:e2e --workspace @calendar/api -- test/app.e2e-spec.ts -t "/health"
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
