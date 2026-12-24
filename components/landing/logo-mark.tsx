"use client";

import { useId } from "react";

/**
 * Знак: два домика стоят рядом, и в месте, где они соприкасаются, вырезано сердце.
 * Левая половина голубая (он), правая розовая (она) — сердце соединяет обе.
 * Тот же знак в app/icon.svg и в письмах (lib/email/logo.ts).
 * id у каждого знака свои: при одинаковых браузер берёт первый на странице, а если тот скрыт — знак пустой.
 */
export function LogoMark({ className = "" }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-him`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#A9D6EE" />
          <stop offset="1" stopColor="#58A7D3" />
        </linearGradient>
        <linearGradient id={`${id}-her`} x1="1" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#F7A8C8" />
          <stop offset="1" stopColor="#EC6A9C" />
        </linearGradient>
        <clipPath id={`${id}-shape`}>
          <rect width="40" height="40" rx="12" />
        </clipPath>
        <mask id={`${id}-cut`}>
          <rect width="40" height="40" fill="#fff" />
          <path d={MARK_HEART} transform="translate(11.36 15.24) scale(0.72)" fill="#000" />
        </mask>
      </defs>
      <g clipPath={`url(#${id}-shape)`}>
        <rect width="20" height="40" fill={`url(#${id}-him)`} />
        <rect x="20" width="20" height="40" fill={`url(#${id}-her)`} />
      </g>
      <g fill="#fff" mask={`url(#${id}-cut)`}>
        <path d="M7 19.5 13.5 13 19.6 19.1V31H7Z" />
        <path d="M20.4 19.1 26.5 13 33 19.5V31H20.4Z" />
      </g>
    </svg>
  );
}

const MARK_HEART =
  "M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.3 0 5.6 3.1 4.4 6.6-1.7 4.8-9.2 9.4-9.2 9.4Z";
