/**
 * Переход внутри сайта из route handler — с относительным адресом.
 * request.nextUrl.origin за обратным прокси (Docker, Traefik) — это внутренний адрес
 * сервера (0.0.0.0:3000), а не домен сайта; относительный адрес браузер разрешает сам.
 */
export function relativeRedirectInit(path: string): { status: 307; headers: { Location: string } } {
  // Браузеры отбрасывают табы и переводы строк, а «//» и «/\» ведут на чужой сайт
  const clean = path.replace(/[\t\r\n]/g, "");
  return { status: 307, headers: { Location: /^\/(?![/\\])/.test(clean) ? clean : "/" } };
}
