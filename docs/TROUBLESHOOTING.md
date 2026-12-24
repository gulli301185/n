# Неполадки

Логи: Dokploy → сервис → **Logs** → нужный контейнер.

| Симптом | Причина и решение |
|---|---|
| `Set POSTGRES_PASSWORD`, `Set AUTH_SECRET`, `Set NEXT_PUBLIC_APP_URL` | Не заполнена переменная на вкладке Environment |
| Сборка: `exit code 137` или `Killed` | Не хватило памяти. Добавьте swap: [SERVER_SETUP.md](SERVER_SETUP.md) |
| Сборка: ошибка загрузки шрифтов Google | Сервер не достучался до `fonts.googleapis.com` или `fonts.gstatic.com`. Повторите или проверьте сеть |
| `nasip-migrate` — `Exited (0)` | Норма, это одноразовый контейнер |
| `nasip-migrate`: `28P01` | Пароль не совпал. `POSTGRES_PASSWORD` меняли после первого запуска: [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) |
| `nasip-migrate`: `P3009` или `P3018` | Миграция упала: [ROLLBACK.md](ROLLBACK.md) |
| `404 page not found` | Traefik не видит сайт: контейнер ещё не `healthy` или в Domains не те сервис и порт (`nasip-app`, `3000`) |
| `502 Bad Gateway` | Сайт упал: логи `nasip-app` |
| Нет сертификата HTTPS | DNS не указывает на сервер или закрыт порт 80 |
| `/api/health` — 200, `?ready=1` — 503 | Сайт работает, база недоступна: логи `nasip-db` |
| `AUTH_SECRET is not set or shorter than 32 characters` | Создайте новый: `openssl rand -hex 32` |
| Не приходят письма | Нужен пароль **приложения** Google, а не обычный. Проверьте порт 465 у хостинга |
| Вход админа: Telegram не настроен | Выполните `npm run admin:telegram` через `nasip-migrate` |
| Вход админа: Telegram не отправился | Администратор не написал боту `/start` или с сервера недоступен `api.telegram.org` |
| Google: `redirect_uri_mismatch` | URI в Google Cloud не совпадает с `https://домен/api/auth/google/callback` |
| Ссылки в письмах ведут не туда | После смены `NEXT_PUBLIC_APP_URL` не было Deploy |
| Вход заблокирован сразу у многих | Сайт видит один IP на всех: раздел Cloudflare в [SERVER_SETUP.md](SERVER_SETUP.md) |
| Звонок не начинается | Не заданы `LIVEKIT_*` или адрес не `wss://` |
| Звонок начался, но нет видео или звука | Закрыты UDP-порты или нет TURN на своём LiveKit |
| Первую минуту после запуска нет FAQ и текстов страниц | Норма: страницы собраны без базы и обновляются сами |
| После Deploy у части людей ошибка в открытой вкладке | Вкладка со старой версией. Поможет обновление страницы |
| `no space left on device` | `docker builder prune` очистит кэш сборки. **Не** используйте `docker system prune --volumes` |
