import "server-only";

import { Suspense, type ReactNode } from "react";
import { getAuth } from "@/lib/auth/session";

async function Resolve({ user, guest }: { user: ReactNode; guest: ReactNode }) {
  // Только подпись токена, без базы: сессию проверит сам кабинет
  return (await getAuth())?.role === "user" ? user : guest;
}

/** Разное содержимое для вошедшего и гостя. Главная остаётся готовой заранее: эта часть приходит следом. */
export function SignedInSwitch({ user, guest }: { user: ReactNode; guest: ReactNode }) {
  return (
    <Suspense fallback={guest}>
      <Resolve user={user} guest={guest} />
    </Suspense>
  );
}
