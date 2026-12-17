import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Grid, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useRobotStore } from '@/store/useRobotStore';
import { Minimap } from './Minimap';
import { RobotModel } from './RobotModel';
import { VIRTUAL_OBJECTS, type VirtualObject } from './virtualObjects';
import { toWorld } from './world';

const HEX = { red: '#F43F5E', blue: '#3b82f6', green: '#34D399', yellow: '#facc15' };

function Shape({ kind }: { kind: VirtualObject['class'] }) {
  const parts: [THREE.Vector3Tuple, React.ReactNode][] =
    kind === 'bottle'
      ? [
          [[0, 0.28, 0], <cylinderGeometry args={[0.15, 0.15, 0.56, 24]} />],
          [[0, 0.67, 0], <cylinderGeometry args={[0.06, 0.15, 0.22, 24]} />],
          [[0, 0.86, 0], <cylinderGeometry args={[0.06, 0.06, 0.16, 24]} />],
        ]
      : kind === 'chair'
        ? [
            [[0, 0.4, 0], <boxGeometry args={[0.5, 0.06, 0.5]} />],
            [[0, 0.7, -0.22], <boxGeometry args={[0.5, 0.56, 0.06]} />],
            ...([-0.21, 0.21].flatMap((x) =>
              [-0.21, 0.21].map((z) => [[x, 0.2, z], <boxGeometry args={[0.06, 0.4, 0.06]} />]),
            ) as [THREE.Vector3Tuple, React.ReactNode][]),
          ]
        : [
            [[0, 0.55, 0], <capsuleGeometry args={[0.19, 0.6, 8, 20]} />],
            [[0, 1.26, 0], <sphereGeometry args={[0.16, 24, 24]} />],
          ];
  return (
    <>
      {parts.map(([position, geometry], i) => (
        <mesh key={i} position={position}>
          {geometry}
          <meshStandardMaterial color="currentcolor" />
        </mesh>
      ))}
    </>
  );
}

/** Etiqueta como sprite (el Html de drei falla al montarse dos veces en StrictMode). */
function Label({ text, y }: { text: string; y: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'rgba(20, 26, 35, 0.9)';
      ctx.strokeStyle = '#27313F';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(4, 4, 504, 88, 44);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E6EDF3';
      ctx.font = '600 50px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 256, 50);
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [text]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <sprite position={[0, y, 0]} scale={[0.95, 0.178, 1]}>
      <spriteMaterial map={texture} transparent fog={false} />
    </sprite>
  );
}

const SIDES: [string, number, number][] = [
  ['ARRIBA', 0, -2.75],
  ['ABAJO', 0, 2.75],
  ['IZQUIERDA', -2.75, 0],
  ['DERECHA', 2.75, 0],
];

/** Nombre de cada lado pintado en el piso, fijo al mundo. */
function FloorLabel({ text, x, z }: { text: string; x: number; z: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#22D3EE';
      ctx.font = '600 58px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 256, 50);
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [text]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[x, 0.015, z]}>
      <planeGeometry args={[1.5, 0.28]} />
      <meshBasicMaterial map={texture} transparent opacity={0.55} depthWrite={false} />
    </mesh>
  );
}

function Hologram({ object }: { object: VirtualObject }) {
  const ref = useRef<THREE.Group>(null);
  const [x, z] = toWorld(object.x, object.y);
  const color = HEX[object.color];
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    g.position.y = 0.06 + Math.sin(clock.elapsedTime * 1.6 + x) * 0.035;
    g.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial && !o.material.userData.holo) {
        o.material.color.set(color);
        o.material.emissive.set(color);
        o.material.emissiveIntensity = 0.7;
        o.material.transparent = true;
        o.material.opacity = 0.55;
        o.material.userData.holo = true;
      }
    });
  });
  return (
    <group position={[x, 0, z]}>
      <group ref={ref}>
        <Shape kind={object.class} />
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
        <ringGeometry args={[0.38, 0.43, 48]} />
        <meshBasicMaterial color={color} transparent opacity={0.8} />
      </mesh>
      <Label text={object.label} y={object.class === 'person' ? 1.7 : 1.3} />
    </group>
  );
}

/** Marca en el suelo el punto hacia el que va el robot. */
function TargetMarker() {
  const nx = useRobotStore((s) => s.targetNormalizedX);
  const ny = useRobotStore((s) => s.targetNormalizedY);
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    ref.current?.scale.setScalar(1 + Math.sin(clock.elapsedTime * 4) * 0.1);
  });
  if (nx === null || ny === null) return null;
  const [x, z] = toWorld(nx * 600, ny * 600);
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} position={[x, 0.02, z]}>
      <ringGeometry args={[0.5, 0.57, 64]} />
      <meshBasicMaterial color="#34D399" />
    </mesh>
  );
}

function World({ virtual, follow }: { virtual: boolean; follow: boolean }) {
  const robot = useRef<THREE.Group>(null);
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  useFrame((_, dt) => {
    const c = controls.current;
    const g = robot.current;
    if (!c || !g) return;
    const goal = follow ? g.position : new THREE.Vector3();
    const next = c.target.clone();
    next.x = THREE.MathUtils.damp(next.x, goal.x, 4, dt);
    next.z = THREE.MathUtils.damp(next.z, goal.z, 4, dt);
    // Desplazar cámara y objetivo juntos conserva el ángulo elegido por el usuario
    c.object.position.add(next.clone().sub(c.target));
    c.target.copy(next);
    c.update();
  });
  return (
    <>
      <color attach="background" args={['#0A0D12']} />
      <fog attach="fog" args={['#0A0D12', 10, 20]} />
      <hemisphereLight args={['#cfe9ff', '#0A0D12', 1.4]} />
      <directionalLight position={[4, 7, 3]} intensity={2.2} />
      <directionalLight position={[-5, 3, -4]} intensity={0.8} color="#22D3EE" />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01}>
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial color="#0f141c" />
      </mesh>
      <Grid args={[6, 6]} cellSize={0.3} sectionSize={1.5} cellColor="#1c2633" sectionColor="#1d5563" fadeDistance={18} />
      <ContactShadows position-y={0.005} scale={7} blur={2.2} opacity={0.6} far={2} resolution={512} />
      {SIDES.map(([text, x, z]) => <FloorLabel key={text} text={text} x={x} z={z} />)}
      <RobotModel groupRef={robot} />
      {virtual && VIRTUAL_OBJECTS.map((o) => <Hologram key={o.class} object={o} />)}
      <TargetMarker />
      <OrbitControls ref={controls} enablePan={false} minDistance={2.2} maxDistance={11} maxPolarAngle={Math.PI / 2.1} />
    </>
  );
}

export default function Scene3D({ virtual }: { virtual: boolean }) {
  const [follow, setFollow] = useState(false);
  const action = useRobotStore((s) => s.currentAction);
  return (
    <div className="relative h-full w-full bg-[#0A0D12]">
      <Canvas dpr={[1, 2]} camera={{ position: [3.6, 3.8, 5.4], fov: 45 }}>
        <World virtual={virtual} follow={follow} />
      </Canvas>
      <Minimap virtual={virtual} />
      <span className="absolute left-3 top-3 rounded-lg border border-[#27313F] bg-[#141A23]/90 px-3 py-1.5 text-xs font-medium text-[#E6EDF3]">
        {action}
      </span>
      <button
        type="button"
        onClick={() => setFollow((f) => !f)}
        aria-pressed={follow}
        className={`absolute right-3 top-3 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
          follow
            ? 'border-[#22D3EE] bg-[#22D3EE]/15 text-[#22D3EE]'
            : 'border-[#27313F] bg-[#141A23]/90 text-[#E6EDF3] hover:border-[#22D3EE]'
        }`}
      >
        {follow ? 'Siguiendo al robot' : 'Seguir al robot'}
      </button>
    </div>
  );
}
