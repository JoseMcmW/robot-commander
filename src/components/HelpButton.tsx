import { useRef } from 'react';
import { CircleHelp, X } from 'lucide-react';

const COMMANDS = [
  { action: 'Avanzar', example: 'avanza 3 pasos', note: '5 pasos si no dices cuántos (máx. 20)' },
  { action: 'Retroceder', example: 'retrocede 2 pasos', note: '5 pasos si no dices cuántos (máx. 20)' },
  { action: 'Girar a la izquierda', example: 'gira a la izquierda 90', note: '45° si no dices cuánto' },
  { action: 'Girar a la derecha', example: 'gira a la derecha 30', note: '45° si no dices cuánto' },
  { action: 'Girar hacia un objeto', example: 'gira hacia la persona', note: 'Queda de frente, sin avanzar. También: mira, apunta' },
  { action: 'Ir hacia un objeto', example: 've hacia la silla', note: 'Frena antes de llegar. También: busca, acércate' },
  { action: 'Buscar por color', example: 'busca el objeto rojo', note: 'Rojo, azul, verde o amarillo' },
  { action: 'Objeto y color', example: 've hacia la botella verde', note: '' },
  { action: 'Detenerse', example: 'detente', note: 'También: para, frena, alto' },
];

export function HelpButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label="Ver comandos disponibles"
        className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/[0.07] bg-[#141A23]/80 text-slate-300 transition-colors hover:border-[#22D3EE]/40 hover:text-[#22D3EE]"
      >
        <CircleHelp size={19} />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="help-title"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto max-h-[85dvh] w-[min(92vw,28rem)] rounded-2xl border border-white/10 bg-[#141A23] p-0 text-[#E6EDF3] shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >
        <div className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="help-title" className="text-sm font-semibold">¿Qué le puedo decir?</h2>
            <form method="dialog">
              <button aria-label="Cerrar" className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white">
                <X size={18} />
              </button>
            </form>
          </div>
          <ul className="space-y-1.5">
            {COMMANDS.map((c) => (
              <li key={c.action} className="rounded-xl bg-black/25 px-3 py-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="text-xs text-slate-400">{c.action}</span>
                  <span className="text-xs font-medium text-[#22D3EE]">“{c.example}”</span>
                </div>
                {c.note && <p className="mt-0.5 text-[11px] text-slate-500">{c.note}</p>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
            Una acción por comando. Con objetos virtuales hay una botella verde, una silla roja y una persona azul; con tu cámara puedes pedir cualquiera de los 80 objetos que detecta COCO-SSD. El lenguaje libre se interpreta con Gemini.
          </p>
        </div>
      </dialog>
    </>
  );
}
