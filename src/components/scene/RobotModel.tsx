import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useRobotStore, type Activity } from '@/store/useRobotStore';
import { toWorld } from './world';

const LED_COLORS: Record<Activity, string> = {
  idle: '#3b4a5c',
  listening: '#22D3EE',
  thinking: '#F59E0B',
  scanning: '#22D3EE',
  moving: '#22D3EE',
  arrived: '#34D399',
  not_found: '#F43F5E',
};

const WHEEL_R = 0.13;
const WHEELS = [
  [0.25, -0.38], [-0.25, -0.38], // izquierda (-Z)
  [0.25, 0.38], [-0.25, 0.38], // derecha (+Z)
] as const;
const WIRES = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
const wireCurves = WIRES.map((_, i) => {
  const z = (i - 2.5) * 0.035;
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, 0.33, z),
    new THREE.Vector3(0.08, 0.47 + i * 0.008, z * 1.8),
    new THREE.Vector3(0.38, 0.4, z),
  ]);
});

function Wheel({ x, z, refFn }: { x: number; z: number; refFn: (g: THREE.Group | null) => void }) {
  const out = Math.sign(z);
  return (
    <group position={[x, WHEEL_R, z]}>
      <group ref={refFn}>
        <mesh rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[WHEEL_R, WHEEL_R, 0.11, 32]} />
          <meshStandardMaterial color="#15181d" roughness={0.95} />
        </mesh>
        {Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R, 0]} rotation-z={a}>
              <boxGeometry args={[0.025, 0.03, 0.115]} />
              <meshStandardMaterial color="#0b0d10" roughness={1} />
            </mesh>
          );
        })}
        <mesh rotation-x={Math.PI / 2} position-z={out * 0.058}>
          <cylinderGeometry args={[0.085, 0.085, 0.012, 24]} />
          <meshStandardMaterial color="#facc15" roughness={0.45} />
        </mesh>
        {[0, Math.PI / 2].map((a) => (
          <mesh key={a} rotation-z={a} position-z={out * 0.068}>
            <boxGeometry args={[0.15, 0.022, 0.012]} />
            <meshStandardMaterial color="#a16207" />
          </mesh>
        ))}
      </group>
      {/* motor */}
      <mesh position={[0, 0, -out * 0.15]} castShadow>
        <boxGeometry args={[0.26, 0.085, 0.17]} />
        <meshStandardMaterial color="#eab308" roughness={0.5} />
      </mesh>
    </group>
  );
}

function Plate({ y }: { y: number }) {
  return (
    <mesh position-y={y}>
      <boxGeometry args={[0.86, 0.025, 0.5]} />
      <meshPhysicalMaterial color="#bfefff" transparent opacity={0.28} roughness={0.08} clearcoat={1} depthWrite={false} />
    </mesh>
  );
}

export function RobotModel({ groupRef }: { groupRef: React.RefObject<THREE.Group | null> }) {
  const wheels = useRef<(THREE.Group | null)[]>([]);
  const head = useRef<THREE.Group>(null);
  const cone = useRef<THREE.Mesh>(null);
  const leds = useRef<THREE.MeshStandardMaterial[]>([]);

  useFrame(({ clock }, dt) => {
    const g = groupRef.current;
    if (!g) return;
    const { x, y, rotation, activity } = useRobotStore.getState();
    const [tx, tz] = toWorld(x, y);
    const targetYaw = -THREE.MathUtils.degToRad(rotation);
    const prev = g.position.clone();
    const prevYaw = g.rotation.y;
    g.position.x = THREE.MathUtils.damp(g.position.x, tx, 7, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, tz, 7, dt);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, targetYaw, 7, dt);

    // Giro de ruedas: avance proyectado sobre el frente + giro diferencial
    const forward =
      (g.position.x - prev.x) * Math.cos(prevYaw) - (g.position.z - prev.z) * Math.sin(prevYaw);
    const dYaw = g.rotation.y - prevYaw;
    WHEELS.forEach(([, z], i) => {
      const w = wheels.current[i];
      if (w) w.rotation.z -= (forward + dYaw * z) / WHEEL_R;
    });

    const t = clock.elapsedTime;
    const scanning = activity === 'scanning';
    if (head.current) {
      head.current.rotation.y = scanning
        ? Math.sin(t * 3) * 0.8
        : THREE.MathUtils.damp(head.current.rotation.y, 0, 6, dt);
    }
    if (cone.current) cone.current.visible = scanning;
    const pulse = activity === 'idle' ? 0.6 : 1.8 + Math.sin(t * 6) * 0.9;
    for (const m of leds.current) {
      m.color.set(LED_COLORS[activity]);
      m.emissive.set(LED_COLORS[activity]);
      m.emissiveIntensity = pulse;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, 1.5]} rotation-y={Math.PI / 2}>
      <Plate y={0.19} />
      <Plate y={0.31} />
      {WHEELS.map(([x, z], i) => (
        <Wheel key={i} x={x} z={z} refFn={(g) => { wheels.current[i] = g; }} />
      ))}
      {/* separadores de bronce */}
      {[-0.38, 0.38].flatMap((x) => [-0.2, 0.2].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 0.25, z]}>
          <cylinderGeometry args={[0.018, 0.018, 0.12, 6]} />
          <meshStandardMaterial color="#c9a227" metalness={0.9} roughness={0.3} />
        </mesh>
      )))}
      {/* placa controladora */}
      <mesh position={[-0.17, 0.345, 0]} castShadow>
        <boxGeometry args={[0.34, 0.035, 0.28]} />
        <meshStandardMaterial color="#1d4ed8" roughness={0.5} />
      </mesh>
      <mesh position={[-0.13, 0.375, 0]}>
        <boxGeometry args={[0.12, 0.03, 0.09]} />
        <meshStandardMaterial color="#0b0d10" />
      </mesh>
      <mesh position={[-0.32, 0.39, -0.08]}>
        <boxGeometry args={[0.08, 0.06, 0.07]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.25} />
      </mesh>
      {/* batería */}
      <mesh position={[0, 0.24, 0]}>
        <boxGeometry args={[0.36, 0.08, 0.22]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      {wireCurves.map((c, i) => (
        <mesh key={i}>
          <tubeGeometry args={[c, 20, 0.008, 6]} />
          <meshStandardMaterial color={WIRES[i]} roughness={0.6} />
        </mesh>
      ))}
      {/* LEDs de estado */}
      {[-0.22, 0.22].map((z, i) => (
        <mesh key={z} position={[-0.39, 0.345, z]}>
          <sphereGeometry args={[0.028, 16, 16]} />
          <meshStandardMaterial ref={(m) => { if (m) leds.current[i] = m; }} />
        </mesh>
      ))}
      {/* sensor HC-SR04 sobre servo */}
      <group ref={head} position={[0.4, 0.32, 0]}>
        <mesh position-y={0.04}>
          <boxGeometry args={[0.09, 0.08, 0.12]} />
          <meshStandardMaterial color="#2563eb" />
        </mesh>
        <mesh position-y={0.14} castShadow>
          <boxGeometry args={[0.035, 0.14, 0.34]} />
          <meshStandardMaterial color="#1e40af" roughness={0.5} />
        </mesh>
        {[-0.085, 0.085].map((z) => (
          <group key={z} position={[0.045, 0.14, z]} rotation-z={-Math.PI / 2}>
            <mesh>
              <cylinderGeometry args={[0.058, 0.058, 0.065, 24]} />
              <meshStandardMaterial color="#d1d5db" metalness={0.95} roughness={0.2} />
            </mesh>
            <mesh position-y={0.035}>
              <cylinderGeometry args={[0.043, 0.043, 0.01, 24]} />
              <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={1.8} />
            </mesh>
          </group>
        ))}
        <mesh ref={cone} visible={false} position={[1.1, 0.14, 0]} rotation-z={Math.PI / 2}>
          <coneGeometry args={[0.65, 2, 40, 1, true]} />
          <meshBasicMaterial color="#22D3EE" transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </group>
    </group>
  );
}
