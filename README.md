# Календарь звонков

[![CI](https://github.com/evgeniy-skt/ai-for-developers-project-386/actions/workflows/ci.yml/badge.svg)](https://github.com/evgeniy-skt/ai-for-developers-project-386/actions/workflows/ci.yml)
[![hexlet-check](https://github.com/evgeniy-skt/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/evgeniy-skt/ai-for-developers-project-386/actions)

Сервис для бронирования календаря. Учебный проект [Хекслета](https://ru.hexlet.io/programs/ai-for-developers).

Стек: React, TypeScript, Vite, shadcn/ui, NestJS, npm workspaces и mise.

## Быстрый старт

Нужны Git и [mise](https://mise.jdx.dev/getting-started.html).

```bash
git clone https://github.com/evgeniy-skt/ai-for-developers-project-386.git
cd ai-for-developers-project-386
mise trust
mise install
mise daemons start
```

`mise install` устанавливает инструменты, npm-зависимости и Git-хуки.

После запуска доступны:

- фронтенд: http://localhost:5173;
- API: http://localhost:3100/health.

Остановить серверы:

```bash
mise daemons stop
```

## Проверка проекта

```bash
mise run check
```

Команда запускает линтер, проверку TypeScript и дымовой тест API. GitHub Actions использует ту же команду на каждый push.

## Документация

- [CONTRIBUTING.md](CONTRIBUTING.md) — установка, разработка, команды, тесты и правила коммитов;
- [AGENTS.md](AGENTS.md) — краткие правила для OpenCode;
- [apps/api/AGENTS.md](apps/api/AGENTS.md) — правила для NestJS API.

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>
