import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface DropdownProps {
  icon: ReactNode;
  title: string;
  /** Lo más reciente, visible con el dropdown cerrado */
  summary: string;
  /** Del más nuevo al más viejo */
  items: string[];
  empty: string;
}

export function Dropdown({ icon, title, summary, items, empty }: DropdownProps) {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-2xl border border-white/[0.07] bg-[#141A23]/80 backdrop-blur">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-white/[0.03]"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#22D3EE]/10 text-[#22D3EE]">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">{title}</span>
          <span className="block truncate text-xs text-slate-200">{summary}</span>
        </span>
        <ChevronDown size={16} className={`shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul className="thin-scroll max-h-40 space-y-1 overflow-y-auto border-t border-white/[0.06] p-2 lg:max-h-56">
          {items.length === 0 && <li className="px-2 py-1 text-xs text-slate-500">{empty}</li>}
          {items.map((item, i) => (
            <li
              key={items.length - i}
              className={`break-words rounded-lg px-2 py-1.5 text-xs ${i === 0 ? 'bg-[#22D3EE]/10 text-slate-100' : 'text-slate-400'}`}
            >
              {item}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
