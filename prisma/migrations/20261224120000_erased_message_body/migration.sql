-- Удаление аккаунта стирает текст сообщений: пустой текст разрешён только у удалённых сообщений.
ALTER TABLE "messages" DROP CONSTRAINT "messages_body_length_chk";
ALTER TABLE "messages" ADD CONSTRAINT "messages_body_length_chk"
  CHECK (char_length("body") <= 1000 AND (char_length("body") >= 1 OR "deleted_at" IS NOT NULL));
