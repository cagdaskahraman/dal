import type { LetterState } from '../engine/letters';

/** Çini kuşu. Mektubu yeniyse gagasında zarf, mühürlüyse mercan mührü olur. */
export function Bird({ state, size = 46 }: { state: LetterState; size?: number }) {
  return (
    <svg className="bird-svg" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g stroke="#10246b" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        <path d="M33 47l-2 10M39 47l1 10" fill="none" stroke="#e2452f" strokeWidth="2" />
        <path d="M44 34C52 36 57 42 62 51C54 50 48 48 42 43Z" fill="#2fb1ae" />
        <path d="M46 37l9 9M43 40l8 7" fill="none" strokeWidth="1.1" />
        <path d="M15 21C15 12 26 9 31 16C34 21 40 25 46 33C50 40 45 48 36 49C24 50 16 42 18 32C18 28 15 26 15 21Z" fill="#fbfdfc" />
        <path d="M27 29C35 27 44 31 49 40C41 45 30 43 27 29Z" fill="#1c3fa3" />
        <path d="M31 32c4 1 9 4 12 7M31 36c3 1 6 3 8 5" fill="none" stroke="#8fdcd3" strokeWidth="1.4" />
        <path d="M20 37c1 4 4 7 8 8" fill="none" stroke="#2fb1ae" strokeWidth="2" />
        <path d="M15 19L7 22L15 24Z" fill="#e2452f" />
        <path d="M25 11c1-4 4-5 6-7M27 12c3-2 6-2 8-3" fill="none" stroke="#1c3fa3" strokeWidth="1.8" />
        <circle cx="21" cy="19" r="2" fill="#10246b" stroke="none" />
        {(state === 'yeni' || state === 'muhurlu') && (
          <g transform="translate(1 24) rotate(-8)">
            <rect width="19" height="13" rx="1" fill="#fbfdfc" />
            <path d="M0 1l9.500 7L19 1" fill="none" strokeWidth="1.2" />
            {state === 'muhurlu' && <circle cx="9.500" cy="7.500" r="3.200" fill="#e2452f" strokeWidth="1" />}
          </g>
        )}
      </g>
    </svg>
  );
}
