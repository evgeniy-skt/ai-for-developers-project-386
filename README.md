# Календарь звонков

[![CI](https://github.com/evgeniy-skt/ai-for-developers-project-386/actions/workflows/ci.yml/badge.svg)](https://github.com/evgeniy-skt/ai-for-developers-project-386/actions/workflows/ci.yml)
[![hexlet-check](https://github.com/evgeniy-skt/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/evgeniy-skt/ai-for-developers-project-386/actions)

Сервис для бронирования календаря. Учебный проект [Хекслета](https://ru.hexlet.io/programs/ai-for-developers).

Стек: React, TypeScript, Vite, shadcn/ui, NestJS, npm workspaces и mise.

## Быстрый старт

Нужны Git, [mise](https://mise.jdx.dev/getting-started.html), Docker и Google Chrome.

```bash
git clone https://github.com/evgeniy-skt/ai-for-developers-project-386.git
cd ai-for-developers-project-386
mise trust
mise install
mise run check
```

`mise install` устанавливает инструменты, npm-зависимости и Git-хуки.

Для запуска приложений [подготовьте PostgreSQL и `.env`](CONTRIBUTING.md#локальный-запуск), примените миграции и запустите `mise daemons start`. Доступ к разделу владельца открыт всем посетителям. Используйте только тестовые данные.

- фронтенд: http://127.0.0.1:5173;
- API: http://127.0.0.1:3100/health.

Остановить серверы:

```bash
mise daemons stop
```

## Проверка проекта

```bash
mise run check
```

Команда запускает линтер, проверку TypeScript, тесты API с PostgreSQL, браузерный сценарий и тесты React. GitHub Actions использует ту же команду на каждый push.

## Документация

- [CONTRIBUTING.md](CONTRIBUTING.md) — установка, разработка, команды, тесты и правила коммитов;
- [AGENTS.md](AGENTS.md) — краткие правила для OpenCode;
- [apps/api/AGENTS.md](apps/api/AGENTS.md) — правила для NestJS API.

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>
