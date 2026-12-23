import { useEffect, useId, useRef, type ReactNode } from 'react';

const PATHS: Record<string, string> = {
  agac: 'M12 21v-8M12 15c-3 0-6-2-6-5.5S8.500 3 12 3s6 3 6 6.500S15 15 12 15M12 13l-2.500-2.500M12 11l2.500-2.500',
  saglik: 'M12 20C5 15.500 3 12 3 8.800A4.600 4.600 0 0 1 12 7a4.600 4.600 0 0 1 9 1.800c0 3.200-2 6.700-9 11.200zM6.500 11.500h3l1.500-2.500 2 4.500 1.500-2h3',
  para: 'M12 21a7 7 0 0 1-7-7c0-4 3-6.500 7-6.500s7 2.500 7 6.500a7 7 0 0 1-7 7zM9.500 7.800 8.500 3.500l2.200 1.700L12 3l1.300 2.200 2.200-1.700-1 4.300',
  pano: 'M4 4h16v16H4zM12 4v16M4 12h16M8 6.500v3M6.500 8h3M16 14.500v3M14.500 16h3',
  sen: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.7-4 3.600-6 7.500-6s6.800 2 7.500 6',
  ok: 'M5 12.500l4.500 4.500L19 7.500',
  kapat: 'M6 6l12 12M18 6L6 18',
  geri: 'M14.500 5.500L8 12l6.500 6.500',
  nota: 'M9 18.500V5l10-2v13.500M9 18.500a2.700 2.300 0 1 1-5.400 0 2.700 2.300 0 0 1 5.400 0zM19 16.500a2.700 2.300 0 1 1-5.400 0 2.700 2.300 0 0 1 5.400 0z',
  dur: 'M8 5v14M16 5v14',
  ses: 'M4 10v4h3.500l5 4V6l-5 4zM16 9.500c1.300 1.500 1.300 3.500 0 5M18.500 7c2.700 3 2.700 7 0 10',
  sessiz: 'M4 10v4h3.500l5 4V6l-5 4zM16.500 9.500l5 5M21.500 9.500l-5 5',
  paylas: 'M12 15V4M8 7.500L12 3.500l4 4M5 13v6.500h14V13',
};

export function Icon({ name, size = 24 }: { name: keyof typeof PATHS | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Yerel <dialog>: odak tuzağı ve Esc tarayıcıdan gelir. */
export function Sheet({ title, onClose, children, className = '' }: { title: string; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} className={`sheet ${className}`} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="sheet-in">
        <header className="sheet-head">
          <h2 id={id}>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Kapat"><Icon name="kapat" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function Meter({ ratio, label }: { ratio: number; label: string }) {
  const v = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
  return (
    <div className="meter" role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${v}%` }} />
    </div>
  );
}

export function Chips<T extends string>({ options, value, onChange, label, ranked }: {
  options: [T, string][]; value: T[]; onChange: (v: T[]) => void; label: string; ranked?: boolean;
}) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map(([k, text]) => {
        const i = value.indexOf(k);
        const on = i >= 0;
        return (
          <button key={k} type="button" className="chip" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== k) : [...value, k])}>
            {text}{ranked && i === 0 && <small>asıl sebep</small>}
          </button>
        );
      })}
    </div>
  );
}

export function Choice<T extends string>({ options, value, onChange, label }: { options: [T, string][]; value: T; onChange: (v: T) => void; label: string }) {
  const name = useId();
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div className="chips">
        {options.map(([k, text]) => (
          <label key={k} className="chip" data-on={value === k || undefined}>
            <input type="radio" name={name} checked={value === k} onChange={() => onChange(k)} />{text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Stepper({ label, value, onChange, min, max, step = 1, unit, range }: {
  label: string; value: number; onChange: (n: number) => void; min: number; max: number; step?: number; unit?: string; range?: boolean;
}) {
  const id = useId();
  const set = (n: number) => onChange(Math.min(max, Math.max(min, Math.round(n / step) * step)));
  return (
    <div className="stepper">
      <label htmlFor={id}>{label}</label>
      <div className="stepper-row">
        <button type="button" className="round-btn" onClick={() => set(value - step)} disabled={value <= min} aria-label={`${label}: azalt`}>−</button>
        <span className="stepper-val">
          <input id={id} type="number" inputMode="numeric" value={value} min={min} max={max} step={step}
            onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) onChange(Math.min(max, n)); }}
            onBlur={() => set(value)} />
          {unit && <em>{unit}</em>}
        </span>
        <button type="button" className="round-btn" onClick={() => set(value + step)} disabled={value >= max} aria-label={`${label}: artır`}>+</button>
      </div>
      {range && <input type="range" min={min} max={max} step={step} value={value} aria-label={`${label}, kaydırıcı`} onChange={(e) => onChange(Number(e.target.value))} />}
    </div>
  );
}

const p2 = (n: number) => String(n).padStart(2, '0');
export const toLocalInput = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const toDateInput = (d: Date) => toLocalInput(d).slice(0, 10);
