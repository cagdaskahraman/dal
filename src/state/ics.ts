import type { AppState } from '../engine/types';
import { healthStatus } from '../engine/health';
import { dayKey } from '../engine/time';
import { onIos } from './install';

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/** RFC 5545: satırlar 75 bayta bölünür, Türkçe harfler ortadan kesilmez. */
export function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = '';
  let size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 74) {
      out.push(cur);
      cur = ' ';
      size = 1;
    }
    cur += ch;
    size += n;
  }
  out.push(cur);
  return out.join('\r\n');
}

/** Önümüzdeki sağlık eşikleri, telefonun kendi takvimine eklenmek üzere. */
export function milestonesIcs(st: AppState, now: Date): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dal//Saglik esikleri//TR', 'CALSCALE:GREGORIAN'];
  for (const h of healthStatus(st, now)) {
    if (h.done || h.at.getTime() <= now.getTime()) continue;
    lines.push(
      'BEGIN:VEVENT', `UID:dal-${h.m.id}-${h.at.getTime()}@dal`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(h.at)}`,
      `DTEND:${stamp(new Date(h.at.getTime() + 15 * 60_000))}`, `SUMMARY:${esc(`${h.m.when} dumansız: ${h.m.title}`)}`,
      `DESCRIPTION:${esc(h.m.body)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(h.m.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function download(name: string, content: string | Blob, type = 'text/plain') {
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** iPhone'da ana ekrandan açılan uygulamada dosya indirme güvenilir değil, paylaşım menüsünden "Dosyalara Kaydet" kullanılır. */
export async function saveBackup(st: AppState, now: Date) {
  const name = `dal-yedek-${dayKey(now)}.json`;
  const file = new File([JSON.stringify(st)], name, { type: 'application/json' });
  if (onIos() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  download(name, file, 'application/json');
}
