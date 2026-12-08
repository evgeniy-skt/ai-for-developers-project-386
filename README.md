# Календарь звонков

[![CI](https://github.com/evgeniy-skt/ai-for-developers-project-386/actions/workflows/ci.yml/badge.svg)](https://github.com/evgeniy-skt/ai-for-developers-project-386/actions/workflows/ci.yml)
[![hexlet-check](https://github.com/evgeniy-skt/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/evgeniy-skt/ai-for-developers-project-386/actions)

Сервис для бронирования календаря. Учебный проект [Хекслета](https://ru.hexlet.io/programs/ai-for-developers).

## Стек

- React, TypeScript и Vite для фронтенда;
- shadcn/ui и Tailwind CSS для интерфейса;
- NestJS для бэкенда;
- npm workspaces для монорепозитория;
- mise для инструментов, задач и фоновых серверов;
- hk для Git-хуков;
- Vitest и Supertest для дымового теста;
- Oxlint для проверки кода.

## Установка

Нужны Git и [mise](https://mise.jdx.dev/getting-started.html). Остальные инструменты устанавливает mise.

```bash
git clone https://github.com/evgeniy-skt/ai-for-developers-project-386.git
cd ai-for-developers-project-386
mise trust
mise install
```

`mise install` устанавливает Node.js, hk и pitchfork. Затем хук `postinstall` запускает `mise run setup`: устанавливает npm-зависимости и подключает Git-хуки.

## Локальный запуск

```bash
mise daemons start
```

После запуска доступны:

- фронтенд: http://localhost:5173;
- бэкенд: http://localhost:3100/health.

Управление серверами:

```bash
mise daemons status
mise daemons logs api
mise daemons logs web
mise daemons restart
mise daemons stop
```

## Проверки

Запустить линтер, проверку TypeScript и дымовой тест одной командой:

```bash
mise run check
```

Дымовой тест создаёт NestJS-приложение и проверяет, что `GET /health` возвращает `200 OK` и `{ "status": "ok" }`.

Отдельные задачи:

```bash
mise run lint
mise run typecheck
mise run test
mise run build
```

GitHub Actions запускает `mise run check` на каждый push. По мере разработки новые тесты добавляются в задачу `check`.

## Коммиты

Используем [Conventional Commits](https://www.conventionalcommits.org/ru/):

```text
feat(api): add booking endpoint
fix(web): correct calendar rendering
chore(ci): update checks
```

Git-хуки через hk запускают линтер перед коммитом, все проверки перед push и проверяют формат сообщения коммита.

## Структура

```text
apps/
  api/    NestJS
  web/    React + Vite
```

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>
