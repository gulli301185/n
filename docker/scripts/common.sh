# Общие функции backup.sh и restore.sh. Контейнеры ищем по меткам Compose, поэтому скрипты
# работают и с make up, и с Dokploy (там имя проекта задаёт Dokploy), без файла .env.
set -Eeuo pipefail
umask 077

die() { echo "Ошибка: $*" >&2; exit 1; }

# find_container <сервис> [all] — id единственного контейнера сервиса
find_container() {
  local flags=(-q --filter "label=com.docker.compose.service=$1" --filter "label=com.docker.compose.oneoff=False") ids
  [ -z "${PROJECT:-}" ] || flags+=(--filter "label=com.docker.compose.project=$PROJECT")
  [ "${2:-}" != all ] || flags+=(-a)
  ids=$(docker ps "${flags[@]}")
  [ -n "$ids" ] || die "контейнер $1 не найден${PROJECT:+ в проекте $PROJECT}"
  [ "$(wc -l <<<"$ids")" -eq 1 ] || die "найдено несколько контейнеров $1 — укажите проект: PROJECT=имя"
  echo "$ids"
}
