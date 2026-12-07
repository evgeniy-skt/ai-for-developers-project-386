# API

Бэкенд календаря звонков на NestJS.

Из корня репозитория:

```bash
mise daemons start api
mise run test
mise run build
```

При запуске через mise API слушает порт `3100`. Проверка состояния: `GET http://localhost:3100/health`.

Ответ:

```json
{ "status": "ok" }
```
