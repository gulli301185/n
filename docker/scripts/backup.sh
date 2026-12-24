#!/usr/bin/env bash
# Резервная копия: база данных и файлы (фото, селфи). Сайт не останавливается.
#   docker/scripts/backup.sh            → backups/nasip-ГГГГММДД-ЧЧММСС.dump и .files.tar.gz
#   PROJECT=имя BACKUP_DIR=/srv/backups KEEP_DAYS=14 docker/scripts/backup.sh
# KEEP_DAYS — удалить в BACKUP_DIR копии nasip-* старше N дней (по умолчанию ничего не удаляется).
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

BACKUP_DIR=${BACKUP_DIR:-backups}
[[ "${KEEP_DAYS:-0}" =~ ^[0-9]+$ ]] || die "KEEP_DAYS — целое число дней"
db=$(find_container nasip-db)
app=$(find_container nasip-app)
mkdir -p "$BACKUP_DIR"
base="$BACKUP_DIR/nasip-$(date -u +%Y%m%d-%H%M%S)"
trap 'rm -f "$base.dump.part" "$base.files.tar.gz.part"' EXIT

# Сначала база, потом файлы: у каждой записи о фото в копии будет и сам файл
docker exec "$db" sh -c 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner --no-acl' >"$base.dump.part"
docker exec -i "$db" pg_restore --list <"$base.dump.part" >/dev/null || die "копия базы не читается"

# Код 1 у tar — файл изменился или удалён во время чтения (пользователь удалил фото): копия годная
code=0
docker exec "$app" tar -C /data/storage -czf - . >"$base.files.tar.gz.part" || code=$?
[ "$code" -le 1 ] || die "не удалось скопировать файлы (код $code)"
gzip -t "$base.files.tar.gz.part" || die "архив файлов повреждён"

mv "$base.dump.part" "$base.dump"
mv "$base.files.tar.gz.part" "$base.files.tar.gz"
echo "Готово:"
du -h "$base.dump" "$base.files.tar.gz"

if [ "${KEEP_DAYS:-0}" -gt 0 ]; then
  find "$BACKUP_DIR" -maxdepth 1 -type f \( -name 'nasip-*.dump' -o -name 'nasip-*.files.tar.gz' \) -mtime "+$KEEP_DAYS" -print -delete
fi
