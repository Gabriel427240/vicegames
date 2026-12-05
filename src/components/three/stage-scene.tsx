"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * Palco de show do hero: estrela da marca girando sob refletores, com poeira no ar.
 * Tudo procedural (sem modelos para baixar). Carregado só via dynamic import, depois do conteúdo.
 */

const BRAND = new THREE.Color("#fcc400");

function starShape(outer = 1, inner = 0.45, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  return shape;
}

function Star({ animate }: { animate: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(starShape(), {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    g.center();
    return g;
  }, []);
  const pointer = useThree((s) => s.pointer);

  useFrame((state, dt) => {
    const m = ref.current;
    if (!m) return;
    if (animate) m.rotation.y += dt * 0.6;
    // Inclina levemente na direção do ponteiro (ou do toque).
    m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, -pointer.y * 0.25, 0.05);
    m.position.y = 1.35 + (animate ? Math.sin(state.clock.elapsedTime * 1.2) * 0.06 : 0);
  });

  return (
    <mesh ref={ref} geometry={geometry} position={[0, 1.35, 0]} castShadow>
      <meshStandardMaterial
        color={BRAND}
        metalness={0.75}
        roughness={0.28}
        emissive={BRAND}
        emissiveIntensity={0.12}
      />
    </mesh>
  );
}

/** Cone de luz visível (aditivo, some nas pontas). */
const beamMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color("#fff2c2") }, uOpacity: { value: 0.22 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv;
      void main(){ float a = pow(vUv.y, 1.6) * uOpacity; gl_FragColor = vec4(uColor, a); }`,
  });

function Beam({
  x,
  tilt,
  phase,
  animate,
}: {
  x: number;
  tilt: number;
  phase: number;
  animate: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const material = useMemo(beamMaterial, []);
  useFrame((state) => {
    if (!ref.current || !animate) return;
    ref.current.rotation.z = tilt + Math.sin(state.clock.elapsedTime * 0.5 + phase) * 0.12;
  });
  return (
    <group ref={ref} position={[x, 4.2, -0.6]} rotation={[0, 0, tilt]}>
      <mesh position={[0, -2.1, 0]} material={material}>
        <coneGeometry args={[1.1, 4.2, 32, 1, true]} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.14, 0.18, 0.3, 16]} />
        <meshStandardMaterial color="#222" metalness={0.8} roughness={0.4} />
      </mesh>
    </group>
  );
}

function Truss() {
  return (
    <group position={[0, 4.35, -0.6]}>
      <mesh>
        <boxGeometry args={[9, 0.12, 0.12]} />
        <meshStandardMaterial color="#2a2a2e" metalness={0.9} roughness={0.35} />
      </mesh>
      {[-4.4, 4.4].map((x) => (
        <mesh key={x} position={[x, -2.2, 0]}>
          <boxGeometry args={[0.12, 4.4, 0.12]} />
          <meshStandardMaterial color="#2a2a2e" metalness={0.9} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

function Dust({ count, animate }: { count: number; animate: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * 9;
      p[i * 3 + 1] = Math.random() * 4.5;
      p[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    return p;
  }, [count]);
  useFrame((_, dt) => {
    if (ref.current && animate) ref.current.rotation.y += dt * 0.02;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#ffe9a3" size={0.025} transparent opacity={0.55} depthWrite={false} />
    </points>
  );
}

function Floor() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[7, 64]} />
        <meshStandardMaterial color="#0d0d0f" metalness={0.6} roughness={0.45} />
      </mesh>
      {/* Anel de luz no chão do palco */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[1.25, 1.32, 96]} />
        <meshBasicMaterial color={BRAND} transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

/** Aproxima a câmera conforme a página rola (o hero sai de cena). */
function ScrollCamera({ animate }: { animate: boolean }) {
  const camera = useThree((s) => s.camera);
  useFrame((state) => {
    const progress = animate ? Math.min(1, window.scrollY / window.innerHeight) : 0;
    // Telas estreitas (celular em pé): câmera mais longe para o palco caber.
    const aspect = state.size.width / Math.max(1, state.size.height);
    const base = aspect < 1.2 ? 7.6 : 6.2;
    const z = base - progress * 1.8;
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, z, 0.1);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 1.6 + progress * 0.4, 0.1);
    camera.lookAt(0, 1.3, 0);
  });
  return null;
}

export default function StageScene({
  animate,
  onReady,
}: {
  animate: boolean;
  onReady?: () => void;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const visible = useRef(true);

  // Pausa a renderização quando o hero sai da tela.
  useEffect(() => {
    const el = wrapper.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      visible.current = !!entry?.isIntersecting;
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const lowEnd = typeof navigator !== "undefined" && (navigator.hardwareConcurrency ?? 8) <= 4;

  return (
    <div ref={wrapper} className="absolute inset-0">
      <Canvas
        dpr={[1, lowEnd ? 1.25 : 1.75]}
        camera={{ position: [0, 1.6, 6.2], fov: 42 }}
        gl={{ antialias: !lowEnd, powerPreference: "default" }}
        frameloop="always"
        onCreated={({ gl }) => {
          gl.setClearColor(0x0a0a0b, 1);
          onReady?.();
        }}
      >
        <PauseWhenHidden visible={visible} />
        <fog attach="fog" args={["#0a0a0b", 6, 13]} />
        <ambientLight intensity={0.25} />
        <spotLight position={[0, 5, 2]} angle={0.5} penumbra={0.8} intensity={60} color="#fff4d6" />
        <spotLight position={[-3, 4, 1]} angle={0.4} penumbra={0.9} intensity={25} color={BRAND} />
        <spotLight position={[3, 4, 1]} angle={0.4} penumbra={0.9} intensity={25} color="#ffffff" />
        <Star animate={animate} />
        <Beam x={-2.4} tilt={-0.35} phase={0} animate={animate} />
        <Beam x={0} tilt={0} phase={1.7} animate={animate} />
        <Beam x={2.4} tilt={0.35} phase={3.1} animate={animate} />
        <Truss />
        <Floor />
        <Dust count={lowEnd ? 250 : 600} animate={animate} />
        <ScrollCamera animate={animate} />
      </Canvas>
    </div>
  );
}

/** Troca o loop para "never" fora da tela e volta ao reaparecer. */
function PauseWhenHidden({ visible }: { visible: React.RefObject<boolean> }) {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const last = useRef(true);
  useEffect(() => {
    const id = window.setInterval(() => {
      const v = !!visible.current && document.visibilityState === "visible";
      if (v !== last.current) {
        last.current = v;
        setFrameloop(v ? "always" : "never");
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [setFrameloop, visible]);
  return null;
}
