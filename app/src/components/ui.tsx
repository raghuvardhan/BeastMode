import { useEffect, useState, type ReactNode } from 'react';
import { toNum } from '../lib/num';
import { Icon } from './Icon';

export function Card({ title, action, children, className = '' }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card p-4 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 mb-3">
          {title && <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Ring({ value, label, sub, color = 'var(--color-brand)', size = 92 }: { value: number; label: string; sub: string; color?: string; size?: number }) {
  const r = 38, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, value));
  return (
    <div className="flex flex-col items-center gap-1.5 min-w-0">
      <svg width={size} height={size} viewBox="0 0 92 92" role="img" aria-label={`${label}: ${sub}`}>
        <circle cx="46" cy="46" r={r} fill="none" strokeWidth="9" className="stroke-slate-200 dark:stroke-slate-800" />
        <circle cx="46" cy="46" r={r} fill="none" strokeWidth="9" stroke={color} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v)} transform="rotate(-90 46 46)" className="transition-[stroke-dashoffset] duration-500" />
        <text x="46" y="51" textAnchor="middle" className="fill-current text-[17px] font-bold">{Math.round(v * 100)}%</text>
      </svg>
      <div className="text-center leading-tight">
        <div className="text-[13px] font-semibold">{label}</div>
        <div className="text-[11px] text-muted truncate">{sub}</div>
      </div>
    </div>
  );
}

export function Check({ checked, onChange, label, meta }: { checked: boolean; onChange: () => void; label: ReactNode; meta?: ReactNode }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} onClick={onChange}
      className="w-full flex items-center gap-3 py-2.5 text-left min-h-11 active:scale-[0.99] transition-transform">
      <span className={`grid place-items-center w-6 h-6 rounded-lg border-2 shrink-0 transition-colors ${checked ? 'bg-brand border-brand text-white' : 'border-slate-300 dark:border-slate-600'}`}>
        {checked && <Icon name="check" className="w-4 h-4" />}
      </span>
      <span className={`flex-1 ${checked ? 'text-muted line-through decoration-slate-400/60' : ''}`}>{label}</span>
      {meta && <span className="text-xs text-muted tabular-nums">{meta}</span>}
    </button>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${checked ? 'bg-brand' : 'bg-slate-300 dark:bg-slate-700'}`}>
      <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
    </button>
  );
}

/** Numeric field that keeps what you type and commits a clean number (or undefined) on blur/enter. */
export function NumField({ value, onCommit, placeholder, className = '', step = 'any', label, min, max }:
  { value: number | undefined; onCommit: (v: number | undefined) => void; placeholder?: string; className?: string; step?: string; label: string; min?: number; max?: number }) {
  const [text, setText] = useState(value === undefined ? '' : String(value));
  useEffect(() => { setText(value === undefined ? '' : String(value)); }, [value]);
  const commit = () => {
    let n = toNum(text);
    if (n !== undefined && min !== undefined) n = Math.max(min, n);
    if (n !== undefined && max !== undefined) n = Math.min(max, n);
    onCommit(n);
    setText(n === undefined ? '' : String(n));
  };
  return (
    <input aria-label={label} inputMode="decimal" type="text" step={step} placeholder={placeholder} value={text}
      onChange={e => setText(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
      className={`field tabular-nums ${className}`} />
  );
}

export function TimeField({ value, onChange, label, className = '' }: { value: string; onChange: (v: string) => void; label: string; className?: string }) {
  return <input aria-label={label} type="time" value={value} onChange={e => e.target.value && onChange(e.target.value)} className={`field w-[8rem] px-2 ${className}`} />;
}

export function TextField({ value, onChange, label, placeholder, className = '' }: { value: string; onChange: (v: string) => void; label: string; placeholder?: string; className?: string }) {
  return <input aria-label={label} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} className={`field min-w-0 ${className}`} />;
}

export function IconButton({ icon, label, onClick, className = '' }: { icon: string; label: string; onClick: () => void; className?: string }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick}
      className={`grid place-items-center w-10 h-10 rounded-xl text-muted hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition ${className}`}>
      <Icon name={icon} />
    </button>
  );
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="card p-3 text-center">
      <div className="text-2xl font-bold tracking-tight tabular-nums">{value}</div>
      <div className="text-[11px] text-muted mt-0.5">{label}</div>
    </div>
  );
}
