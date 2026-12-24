# Nasip — команды для Docker Compose. Справка: make help
# На сервере с Dokploy укажите имя проекта: make logs PROJECT=<appName из Dokploy>
# (up, down, restart и build там не нужны — развёртыванием управляет Dokploy).

PROJECT ?= nasip
ENV_FILE ?= .env
SERVICE ?= nasip-app
FILE ?=
export PROJECT

COMPOSE = docker compose -p $(PROJECT) --env-file $(ENV_FILE) -f docker-compose.yml -f docker-compose.local.yml

.DEFAULT_GOAL := help
.PHONY: help check-env config build up down restart logs ps migrate admin admin-telegram health db-backup db-restore db-shell shell clean

help: ## Показать эту справку
	@awk 'BEGIN {FS = ":.*## "} /^[a-z-]+:.*## / {printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

check-env:
	@test -f $(ENV_FILE) || { echo "Нет файла $(ENV_FILE): cp .env.example .env и заполните раздел Docker"; exit 1; }

config: check-env ## Проверить docker-compose.yml и переменные
	@$(COMPOSE) config -q && echo "Конфигурация верна"

build: check-env ## Собрать образы
	$(COMPOSE) build

up: check-env ## Собрать и запустить (http://localhost:3000)
	$(COMPOSE) up -d --build

down: check-env ## Остановить контейнеры (данные сохраняются)
	$(COMPOSE) down

restart: check-env ## Перезапустить сервер сайта
	$(COMPOSE) restart $(SERVICE)

logs: check-env ## Логи (SERVICE=nasip-db — другой сервис)
	$(COMPOSE) logs -f --tail=200 $(SERVICE)

ps: check-env ## Состояние контейнеров
	$(COMPOSE) ps -a

migrate: check-env ## Применить новые миграции (prisma migrate deploy)
	$(COMPOSE) run --rm nasip-migrate

admin: check-env ## Создать администратора (задаст вопросы)
	$(COMPOSE) run --rm nasip-migrate npm run admin:create

admin-telegram: check-env ## Настроить Telegram-бота для входа администратора
	$(COMPOSE) run --rm nasip-migrate npm run admin:telegram

health: check-env ## Проверить сайт и связь с базой
	@$(COMPOSE) exec -T nasip-app node -e "fetch('http://127.0.0.1:3000/api/health?ready=1').then(async r=>{console.log(r.status,await r.text());process.exit(r.ok?0:1)},e=>{console.error(e.message);process.exit(1)})"

db-backup: ## Копия базы и файлов в backups/
	@docker/scripts/backup.sh

db-restore: ## Восстановить копию: make db-restore FILE=backups/nasip-….dump
	@test -n "$(FILE)" || { echo "Укажите файл: make db-restore FILE=backups/nasip-….dump"; exit 1; }
	@docker/scripts/restore.sh "$(FILE)"

db-shell: check-env ## Консоль PostgreSQL
	$(COMPOSE) exec nasip-db sh -c 'psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"'

shell: check-env ## Командная строка в контейнере сайта
	$(COMPOSE) exec $(SERVICE) sh

clean: check-env ## Убрать контейнеры и собранные образы (тома с данными НЕ удаляются)
	$(COMPOSE) down --remove-orphans --rmi local
