#!/usr/bin/env bash
# Восстановление из копии. Текущие данные НЕ удаляются: копия разворачивается в новую базу,
# и только если всё прошло успешно, базы меняются местами. Прежняя остаётся под именем
# <база>_before_<время>. Файлы из копии добавляются к существующим.
#   docker/scripts/restore.sh backups/nasip-20261224-120000.dump
#   PROJECT=имя docker/scripts/restore.sh файл.dump        CONFIRM=yes — без вопроса
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

dump=${1:-}
[ -n "$dump" ] || die "укажите файл копии: $0 backups/nasip-….dump"
[ -f "$dump" ] || die "файл не найден: $dump"
[[ "$dump" == *.dump ]] || die "нужен файл .dump"
files="${dump%.dump}.files.tar.gz"
db=$(find_container nasip-db)
app=$(find_container nasip-app all)
image=$(docker inspect -f '{{.Config.Image}}' "$app")
name=$(docker exec "$db" printenv POSTGRES_DB)
user=$(docker exec "$db" printenv POSTGRES_USER)
[[ "$name" =~ ^[A-Za-z0-9_]{1,40}$ ]] || die "неподдерживаемое имя базы: $name"
stamp=$(date -u +%Y%m%d%H%M%S)
new="${name}_restore_$stamp"
old="${name}_before_$stamp"
sql() { docker exec "$db" psql -v ON_ERROR_STOP=1 -qAt -U "$user" -d postgres -c "$1"; }

docker exec -i "$db" pg_restore --list <"$dump" >/dev/null || die "файл не является копией pg_dump: $dump"
[ ! -f "$files" ] || gzip -t "$files" || die "архив файлов повреждён: $files"

echo "Копия:  $dump"
if [ -f "$files" ]; then echo "Файлы:  $files"; else echo "Файлы:  архива рядом нет, фото не восстанавливаются"; fi
echo "Куда:   база $name (текущая сохранится как $old)"
echo "Сайт будет недоступен во время переключения."
if [ "${CONFIRM:-}" != yes ]; then
  read -r -p "Введите имя базы ($name) для подтверждения: " answer
  [ "$answer" = "$name" ] || die "отменено"
fi

echo "→ Разворачиваю копию в $new (сайт ещё работает)"
sql "CREATE DATABASE \"$new\" TEMPLATE template0"
if ! docker exec -i "$db" pg_restore -U "$user" -d "$new" --no-owner --no-acl --exit-on-error --single-transaction <"$dump"; then
  sql "DROP DATABASE \"$new\""
  die "копия не развернулась, текущая база не тронута"
fi

if [ -f "$files" ]; then
  echo "→ Возвращаю файлы"
  docker run --rm -i --network none --volumes-from "$app" --entrypoint tar "$image" -C /data/storage --no-overwrite-dir -xzf - <"$files"
fi

echo "→ Переключаю базу"
docker stop "$app" >/dev/null
trap 'docker start "$app" >/dev/null' EXIT
# Обе команды — в одной транзакции: либо обе, либо ни одной
sql "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname IN ('$name','$new') AND pid <> pg_backend_pid()" >/dev/null
sql "BEGIN; ALTER DATABASE \"$name\" RENAME TO \"$old\"; ALTER DATABASE \"$new\" RENAME TO \"$name\"; COMMIT;"

echo "Готово. Прежняя база сохранена: $old"
echo "Если копия старше текущей версии сайта — примените миграции: make migrate (или Redeploy в Dokploy)."
