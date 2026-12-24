# Переменные окружения

В Dokploy задаются на вкладке **Environment**, локально — в файле `.env` (образец — `.env.example`). Не используйте в значениях символ `$`: Compose воспримет его как подстановку.

## Обязательные

| Переменная | Назначение |
|---|---|
| `NEXT_PUBLIC_APP_URL` | Адрес сайта с `https://`. Используется в письмах, push и Google-входе. **Подставляется при сборке:** после смены нужен Deploy. Не секрет |
| `AUTH_SECRET` | Подпись токенов входа и кодов, от 32 символов. Смена разлогинит всех |
| `POSTGRES_PASSWORD` | Пароль базы, только буквы и цифры. **Применяется при первом запуске**, см. ниже |

## Функции

| Переменные | Без них |
|---|---|
| `SMTP_USER`, `SMTP_PASS` | не приходят коды: не работают регистрация и восстановление пароля |
| `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM_NAME` | используются smtp.gmail.com, 465, Nasip. Поддерживается только TLS (465), не STARTTLS (587) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | недоступен вход через Google |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | недоступны видеозвонки. Адрес — `wss://…` |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | нет push-уведомлений. Subject — `mailto:адрес` |
| `BLOB_READ_WRITE_TOKEN` | фото хранятся в томе `nasip-storage` (для VPS так и нужно) |
| `CRON_SECRET` | закрыт `/api/cron/maintenance`. На VPS он не нужен: фоновые задачи выполняет сам сервер |
| `PAYMENT_PROVIDER` | значение ни на что не влияет: провайдер в коде ещё не подключён |

Google: в Google Cloud Console укажите Authorized redirect URI `https://ваш-домен/api/auth/google/callback`.

Ключи push создаются один раз. После смены пользователям придётся заново включать уведомления:

```bash
npx web-push generate-vapid-keys
```

## База и Docker

| Переменная | По умолчанию | Назначение |
|---|---|---|
| `POSTGRES_USER`, `POSTGRES_DB` | `nasip` | применяются при первом запуске |
| `DOCKER_DATABASE_URL` | — | внешняя база вместо встроенной |
| `APP_PORT` | `3000` | порт при `make up`, Dokploy не использует |
| `FORCE_SEED` | — | `1` — повторить начальное заполнение (вернёт удалённые администратором справочники) |
| `DATABASE_URL` | — | только для разработки без Docker; в Docker собирается автоматически |

Заданы в образе, менять не нужно: `PORT`, `HOSTNAME`, `STORAGE_DIR`, `KEEP_ALIVE_TIMEOUT`, `INTERNAL_APP_URL`.

**Смена пароля базы.** Сначала внутри PostgreSQL, затем то же значение в `POSTGRES_PASSWORD` и Deploy:

```bash
docker exec -it КОНТЕЙНЕР_nasip-db psql -U nasip -d nasip -c '\password nasip'
```

## Настройки в базе

Токен Telegram-бота и ID администратора хранятся в таблице `system_settings`, а не в переменных. Задаются командой `npm run admin:telegram`.

## Секреты и браузер

В браузер попадают только переменные с префиксом `NEXT_PUBLIC_`, а такая одна — адрес сайта. Пользователю намеренно передаются публичный VAPID-ключ, адрес LiveKit и временный токен одной комнаты.
