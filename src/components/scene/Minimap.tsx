import { useRobotStore } from '@/store/useRobotStore';
import { VIRTUAL_OBJECTS } from './virtualObjects';

const DOT = { red: '#F43F5E', blue: '#3b82f6', green: '#34D399', yellow: '#facc15' };

/** Vista cenital fija: no rota con la cámara 3D, así siempre se sabe dónde es arriba. */
export function Minimap({ virtual }: { virtual: boolean }) {
  const x = useRobotStore((s) => s.x);
  const y = useRobotStore((s) => s.y);
  const rotation = useRobotStore((s) => s.rotation);
  return (
    <div className="pointer-events-none absolute bottom-2 right-2 w-24 rounded-xl border border-white/10 bg-[#0A0D12]/85 p-1.5 backdrop-blur sm:w-36">
      <svg viewBox="0 0 600 600" className="block w-full" role="img" aria-label="Mapa: posición y orientación del robot">
        <rect x="4" y="4" width="592" height="592" rx="28" fill="#0f141c" stroke="#27313F" strokeWidth="6" />
        <path d="M300 70V530M70 300H530" stroke="#1d5563" strokeWidth="3" strokeDasharray="12 14" />
        {virtual && VIRTUAL_OBJECTS.map((o) => (
          <circle key={o.class} cx={o.x} cy={o.y} r="26" fill={DOT[o.color]} opacity="0.75" />
        ))}
        <g style={{ transform: `translate(${x}px, ${y}px) rotate(${rotation}deg)`, transition: 'transform 150ms linear' }}>
          <circle r="66" fill="#22D3EE" opacity="0.15" />
          <path d="M58 0L-38 42L-18 0L-38 -42Z" fill="#22D3EE" />
        </g>
      </svg>
      <p className="mt-1 text-center text-[9px] uppercase tracking-[0.14em] text-slate-500">Mapa</p>
    </div>
  );
}
