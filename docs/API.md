# REST API

Префикс `/api/v1`. Локальная сессия — HttpOnly cookie; Supabase — `Authorization: Bearer JWT`. Приватные endpoints проверяют владельца; чужие объекты возвращают 404. Входные поля валидируются Zod. Ошибки: JSON `{ "error": "сообщение" }`. Асинхронные действия возвращают 202; результаты проверяются polling-запросами. Идентификаторы — UUID.

| Маршрут | Действие |
|---|---|
| GET /health, GET /config | Проверка сервера, публичная конфигурация без секретов |
| POST /auth/register, /auth/login, /auth/logout | Локальные аккаунты и сессии |
| GET/PATCH/DELETE /users/me | Профиль и удаление аккаунта |
| GET /dashboard | Личные счетчики и проекты |
| GET/POST /projects | Список и создание |
| GET/PATCH/DELETE /projects/:id | Работа с личным проектом |
| GET/POST /projects/:id/sources | Источники проекта, добавление `{sourceId}` |
| DELETE /projects/:id/sources/:sourceId | Удаление связи |
| POST /search | `{query, providers, yearFrom?, yearTo?, type?, sort?, limit?}` |
| GET /search/history, /search/history/:id | История и сохранённая выдача |
| GET /sources/:id | Источник, свои документы и анализы |
| POST/DELETE /sources/:id/save | Добавление `{projectId}` / удаление с `?projectId=` |
| GET /sources/:id/citations?direction=citations\|references | Внешние связи публикации |
| POST /documents/upload | multipart: file, projectId, sourceId?; 25 МБ |
| GET /documents, /documents/:id | Свои документы, текст и статусы |
| GET /documents/:id/download | Файл или подписанная ссылка Storage на 60 секунд |
| DELETE /documents/:id | Удаление файла и записи |
| POST /documents/:id/extract | Повторное извлечение |
| POST /analysis | `{sourceId,documentId?,engine,consent?}` |
| GET /analysis/:id, /analysis/:id/status, /analysis/:id/evidence | Анализ и цитаты |
| POST /analysis/:id/retry | Повтор неуспешного анализа |
| POST /comparisons | `{projectId,sourceIds}` |
| GET/DELETE /comparisons/:id | Сравнение своих материалов |
| GET/POST /reviews | Список / `{projectId,title,sourceIds}` |
| GET/PATCH/DELETE /reviews/:id | Обзор / `{title?,content?}` / удаление |
| POST /reviews/:id/generate | Обработка недостающих источников и компоновка |
| GET /reviews/:id/export?format=pdf\|docx\|txt | Сохранённый текст |
| GET /jobs, /jobs/:id | Личные задания |
| GET /system/status | Доступность интеграций |

`engine`: extractive, ollama, gemini, groq. Для Gemini и Groq обязателен `consent: true`; файл/текст не отправляется внешнему ИИ автоматически при загрузке. Groq принимает до `GROQ_MAX_INPUT_CHARS` символов (по умолчанию 6000); превышение возвращает 422 до создания задания, отсутствие ключа — 503. При 429 от Groq задание остаётся в очереди с отложенным повтором без расходования попытки. Публичный `/config` сообщает доступность движка и лимит, но не ключ. `providers`: crossref, semantic-scholar. `type`: all, article, review, book, conference. `sort`: relevance, newest.
