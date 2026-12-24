# Развёртывание в Dokploy

Нужны: VPS с Dokploy ([SERVER_SETUP.md](SERVER_SETUP.md)), домен и доступ к репозиторию на GitHub.
Названия пунктов меню могут немного отличаться в вашей версии Dokploy.

## 1. Домен

В DNS создайте запись `A`: ваш домен → IP сервера. Сделайте это до первого развёртывания, иначе сертификат HTTPS не выпустится.

## 2. Сервис

1. Подключите GitHub: **Settings → Git → GitHub**.
2. **Projects → Create Project → Create Service → Compose**, тип **Docker Compose** (не Stack: в режиме Stack не работают сборка и порядок запуска).
3. Вкладка **General**: провайдер GitHub, репозиторий `gulli301185/n`, нужная ветка, **Compose Path** — `./docker-compose.yml`.

Запомните **App Name** сервиса (например, `nasip-app-x1y2z3`). Это имя проекта Docker, оно понадобится для команд. Не меняйте его и не создавайте сервис заново: тома с данными привязаны к этому имени.

## 3. Переменные

Вкладка **Environment**. Минимум для запуска:

```dotenv
NEXT_PUBLIC_APP_URL=https://ваш-домен.kg
AUTH_SECRET=
POSTGRES_PASSWORD=
```

Значения создайте на своём компьютере:

```bash
openssl rand -hex 32   # AUTH_SECRET
```

```bash
openssl rand -hex 24   # POSTGRES_PASSWORD
```

Без почты сайт запустится, но **регистрация по e-mail не заработает**. Добавьте сразу:

```dotenv
SMTP_USER=ваш-адрес@gmail.com
SMTP_PASS=пароль приложения Google
MAIL_FROM_NAME=Nasip
```

Google-вход, видеозвонки и push описаны в [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md). `DATABASE_URL` указывать не нужно.

## 4. Домен в Dokploy

Вкладка **Domains → Add Domain**:

| Поле | Значение |
|---|---|
| Service Name | `nasip-app` |
| Host | ваш домен, тот же, что в `NEXT_PUBLIC_APP_URL` |
| Path | `/` |
| Container Port | `3000` |
| HTTPS | включить |
| Certificate | Let's Encrypt |

Прокси Traefik уже есть в Dokploy. Nginx, Caddy и открытые порты в `docker-compose.yml` не нужны.

## 5. Deploy

Нажмите **Deploy**. Порядок запуска:

1. собираются образы;
2. стартует `nasip-db`;
3. `nasip-migrate` применяет миграции, на пустой базе добавляет справочники и завершается. Статус `Exited (0)` у него — норма;
4. стартует `nasip-app`.

Если миграция не прошла, `nasip-app` не запустится: смотрите логи `nasip-migrate`.

## 6. Проверка

```bash
curl https://ваш-домен.kg/api/health?ready=1
```

Ожидаемый ответ: `{"status":"ok","database":"ok"}`.

## 7. Администратор

Вход в админку требует пароль **и код из Telegram**, поэтому нужны обе команды. Сначала создайте бота у @BotFather, узнайте свой числовой ID у @userinfobot и напишите боту `/start`.

На сервере перейдите в папку сервиса:

```bash
cd /etc/dokploy/compose/APP_NAME/code
```

Создайте администратора (пароль не отображается при вводе):

```bash
docker compose -p APP_NAME run --rm nasip-migrate npm run admin:create
```

Подключите Telegram:

```bash
docker compose -p APP_NAME run --rm nasip-migrate npm run admin:telegram
```

Вход: `https://ваш-домен.kg/ru/admin`.

## 8. Обязательно после запуска

- Настройте копии: [DATABASE_BACKUP.md](DATABASE_BACKUP.md).
- Пройдите [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md).

## Обновление

Отправьте изменения в ветку и нажмите **Deploy** (или включите **Auto Deploy**). Во время замены контейнера сайт недоступен несколько секунд. После смены `NEXT_PUBLIC_APP_URL` нужен именно Deploy: адрес подставляется при сборке.

## Важно

- При удалении сервиса **не** отмечайте удаление томов: `nasip-db-data` — база, `nasip-storage` — фото.
- Не запускайте несколько копий `nasip-app`: фото и кэш хранятся на одном сервере.
- `make up`, `down` и `restart` на сервере с Dokploy не используйте: они снимут настройки домена. Команды `make db-backup PROJECT=APP_NAME` и `make logs PROJECT=APP_NAME` безопасны.
