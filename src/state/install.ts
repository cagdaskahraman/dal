import { useSyncExternalStore } from 'react';

/**
 * kurulu: ana ekrandan açılmış. istem: tarayıcı tek dokunuşla kurabiliyor (Android, masaüstü Chrome/Edge).
 * ios: elle eklenmesi gerekiyor. ios-uygulama: Instagram gibi bir uygulamanın içindeki tarayıcı, önce Safari gerekir.
 */
export type InstallMode = 'kurulu' | 'istem' | 'ios' | 'ios-uygulama' | 'yok';

interface Env {
  ua: string;
  touch: number;
  standalone: boolean;
  canPrompt: boolean;
}

/** iPadOS kendini Mac olarak tanıtır, dokunma noktasından ayrılır: Mac'lerde dokunmatik ekran yok. */
export const isIos = (e: Pick<Env, 'ua' | 'touch'>) => /iPhone|iPad|iPod/.test(e.ua) || (/Macintosh/.test(e.ua) && e.touch > 1);

export function installMode(e: Env): InstallMode {
  if (e.standalone) return 'kurulu';
  if (isIos(e)) return /FBAN|FBAV|Instagram|Line\/|Twitter|TikTok|musical_ly/i.test(e.ua) ? 'ios-uygulama' : 'ios';
  return e.canPrompt ? 'istem' : 'yok';
}

interface PromptEvent extends Event {
  prompt(): Promise<unknown>;
}

let deferred: PromptEvent | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

const device = () => ({ ua: navigator.userAgent, touch: navigator.maxTouchPoints });
const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** Olay sayfa açılır açılmaz gelir, React'ten önce dinlenmeli. */
export function listenInstall() {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as PromptEvent; emit(); });
  addEventListener('appinstalled', () => { deferred = null; emit(); });
}

export function useInstallMode(): InstallMode {
  return useSyncExternalStore(
    (f) => { subs.add(f); return () => subs.delete(f); },
    () => installMode({ ...device(), standalone: standalone(), canPrompt: deferred !== null }),
  );
}

/** Tarayıcı istemi yalnız bir kez kullandırır. */
export async function promptInstall() {
  const e = deferred;
  deferred = null;
  await e?.prompt().catch(() => {});
  emit();
}

export const onIos = () => isIos(device());
