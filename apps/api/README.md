# API

Бэкенд календаря звонков на NestJS.

После [подготовки PostgreSQL и `.env`](../../CONTRIBUTING.md#локальный-запуск) из корня репозитория:

```bash
mise exec -- npm run migrate -w @calendar/api
mise daemons start api
mise run test
mise run build
```

При запуске через mise API слушает порт `3100`. Проверка состояния: `GET http://127.0.0.1:3100/health`.

Ответ:

```json
{ "status": "ok" }
```
