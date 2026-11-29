"use client";

import { Component, useEffect, useMemo, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Float, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

/* ══════════════════════════════════════════════════════════════
   AUTOMOTIVE PAINT MATERIAL SYSTEM
   MeshPhysicalMaterial presets. Parameters are initial values —
   each finish is tuned against the studio environment so highlights
   roll off cleanly instead of blowing out.
   ══════════════════════════════════════════════════════════════ */
export interface PaintFinish {
  id: string;
  label: string;
  color: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  /** Per-finish environment response — metallic finishes pull more from the rig. */
  envMapIntensity: number;
}

export const PAINTS: PaintFinish[] = [
  { id: "sapphire", label: "Black Sapphire Metallic", color: "#0D0F12", metalness: 0.85, roughness: 0.15, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.45 },
  { id: "nardo", label: "Nardo Grey", color: "#686D76", metalness: 0.2, roughness: 0.25, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.25 },
  { id: "pearl", label: "Icy Pearl White", color: "#F2F4F7", metalness: 0.3, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.3 },
  { id: "brg", label: "British Racing Green", color: "#0B2E26", metalness: 0.75, roughness: 0.2, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.4 },
  { id: "midnight", label: "Deep Midnight Blue", color: "#0F1E36", metalness: 0.8, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.4 },
  { id: "titanium", label: "Satin Titanium Grey", color: "#383C42", metalness: 0.65, roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.6, envMapIntensity: 1.0 },
];


/* ── Device tier & motion-preference hooks ────────────────────────────────
   Plain useState + useEffect instead of useSyncExternalStore: the snapshot
   getters below are fine in isolation, but pairing them with
   useSyncExternalStore in this tree was triggering React's
   "getSnapshot should be cached" infinite-loop guard, which cascaded into
   a "Maximum update depth exceeded" in the parent HeroSection. A plain
   state hook sidesteps that failure mode entirely while keeping the same
   SSR-safe default (HIGH_TIER / not-reduced) on first paint.
   ══════════════════════════════════════════════════════════════════════ */

const LOW_TIER = Object.freeze({ dprMax: 1.35, shadowBlur: 3.2, shadowRes: 256 });
const HIGH_TIER = Object.freeze({ dprMax: 2, shadowBlur: 1, shadowRes: 512 });

function computeTier() {
  if (typeof window === "undefined") return HIGH_TIER;
  const mobile = window.innerWidth < 768;
  const lowPower = (navigator.hardwareConcurrency ?? 8) <= 4;
  return mobile || lowPower ? LOW_TIER : HIGH_TIER;
}

/** Device tier — caps pixel ratio and shadow quality on modest hardware. */
function useDeviceTier() {
  const [tier, setTier] = useState(HIGH_TIER);

  useEffect(() => {
    setTier(computeTier());
    const onResize = () => setTier(computeTier());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return tier;
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

/* ── Procedural supercar geometry ─────────────────────────────────────── */
function useBodyGeometry() {
  return useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-2.3, 0.3);
    s.lineTo(-2.36, 0.5);
    s.quadraticCurveTo(-2.41, 0.76, -2.02, 0.775); // ducktail lip
    s.quadraticCurveTo(-1.28, 0.68, -0.35, 0.63); // rear deck → beltline
    s.quadraticCurveTo(0.72, 0.588, 1.42, 0.555); // waist to hood
    s.quadraticCurveTo(2.16, 0.5, 2.33, 0.43); // falling nose
    s.lineTo(2.36, 0.3);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 1.56,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.15,
      bevelSegments: 5,
      steps: 1,
      curveSegments: 36,
    });
    g.translate(0, 0, -0.78);
    return g;
  }, []);
}

function useGlasshouseGeometry() {
  return useMemo(() => {
    const c = new THREE.Shape();
    c.moveTo(-1.26, 0.68);
    c.bezierCurveTo(-1.0, 0.75, -0.7, 0.97, -0.27, 1.028); // rear glass → roof
    c.bezierCurveTo(0.13, 1.068, 0.46, 0.93, 0.8, 0.715); // roof → windshield base
    c.closePath();
    const g = new THREE.ExtrudeGeometry(c, {
      depth: 1.18,
      bevelEnabled: true,
      bevelThickness: 0.15,
      bevelSize: 0.14,
      bevelSegments: 5,
      steps: 1,
      curveSegments: 36,
    });
    g.translate(0, 0, -0.59);
    return g;
  }, []);
}

function Wheel({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.345, z]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.345, 0.345, 0.27, 28]} />
        <meshStandardMaterial color="#0a0a0b" roughness={0.94} metalness={0.04} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.208, 0.208, 0.275, 24]} />
        <meshStandardMaterial color="#c9cacd" metalness={1} roughness={0.32} envMapIntensity={1.1} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.282, 20]} />
        <meshStandardMaterial color="#141519" metalness={0.85} roughness={0.45} />
      </mesh>
      {/* Champagne centre cap */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.29, 16]} />
        <meshStandardMaterial color="#D4AF37" metalness={1} roughness={0.28} />
      </mesh>
    </group>
  );
}

function Car({ finish, reduced }: { finish: PaintFinish; reduced: boolean }) {
  const bodyGeo = useBodyGeometry();
  const glassGeo = useGlasshouseGeometry();

  const car = (
    <group position={[0, 0.02, 0]}>
      {/* Body — automotive paint */}
      <mesh geometry={bodyGeo}>
        <meshPhysicalMaterial
          color={finish.color}
          metalness={finish.metalness}
          roughness={finish.roughness}
          clearcoat={finish.clearcoat}
          clearcoatRoughness={finish.clearcoatRoughness}
          envMapIntensity={finish.envMapIntensity}
        />
      </mesh>
      {/* Glass canopy */}
      <mesh geometry={glassGeo}>
        <meshPhysicalMaterial
          color="#07080b"
          metalness={0.9}
          roughness={0.06}
          clearcoat={1}
          clearcoatRoughness={0.04}
          envMapIntensity={2}
        />
      </mesh>

      {/* Splitter, diffuser, skirts — satin trim */}
      <mesh position={[2.28, 0.235, 0]}>
        <boxGeometry args={[0.34, 0.05, 1.62]} />
        <meshStandardMaterial color="#0c0c0e" roughness={0.55} metalness={0.55} />
      </mesh>
      <mesh position={[-2.3, 0.25, 0]}>
        <boxGeometry args={[0.26, 0.09, 1.58]} />
        <meshStandardMaterial color="#0c0c0e" roughness={0.55} metalness={0.55} />
      </mesh>
      {[0.86, -0.86].map((z) => (
        <mesh key={z} position={[0, 0.235, z]}>
          <boxGeometry args={[2.6, 0.06, 0.08]} />
          <meshStandardMaterial color="#0c0c0e" roughness={0.55} metalness={0.55} />
        </mesh>
      ))}

      {/* Headlights — restrained emissive blades (no bloom, no blowout) */}
      {[0.52, -0.52].map((z) => (
        <mesh key={z} position={[2.325, 0.435, z]} rotation={[0, z > 0 ? -0.28 : 0.28, 0]}>
          <boxGeometry args={[0.05, 0.045, 0.42]} />
          <meshStandardMaterial color="#fffdf2" emissive="#fff6d8" emissiveIntensity={1.8} toneMapped={false} />
        </mesh>
      ))}
      {[0.55, -0.55].map((z) => (
        <mesh key={z} position={[2.31, 0.475, z]} rotation={[0, z > 0 ? -0.28 : 0.28, 0]}>
          <boxGeometry args={[0.04, 0.012, 0.46]} />
          <meshStandardMaterial color="#ffffff" emissive="#eaf6ff" emissiveIntensity={1.4} toneMapped={false} />
        </mesh>
      ))}

      {/* Tail light bar */}
      <mesh position={[-2.415, 0.585, 0]}>
        <boxGeometry args={[0.03, 0.035, 1.5]} />
        <meshStandardMaterial color="#ff2418" emissive="#ff1e12" emissiveIntensity={1.7} toneMapped={false} />
      </mesh>

      {/* Ducktail blade — body colour */}
      <mesh position={[-2.12, 0.795, 0]}>
        <boxGeometry args={[0.3, 0.02, 1.35]} />
        <meshPhysicalMaterial
          color={finish.color}
          metalness={finish.metalness}
          roughness={finish.roughness}
          clearcoat={finish.clearcoat}
          clearcoatRoughness={finish.clearcoatRoughness}
          envMapIntensity={finish.envMapIntensity}
        />
      </mesh>

      {/* Mirrors */}
      {[1, -1].map((side) => (
        <group key={side} position={[0.62, 0.76, side * 0.98]}>
          <mesh position={[0, 0, side * -0.06]}>
            <boxGeometry args={[0.09, 0.02, 0.14]} />
            <meshStandardMaterial color="#101114" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.015, side * 0.02]}>
            <boxGeometry args={[0.1, 0.055, 0.075]} />
            <meshPhysicalMaterial color={finish.color} metalness={finish.metalness} roughness={finish.roughness} clearcoat={finish.clearcoat} />
          </mesh>
        </group>
      ))}

      <Wheel x={1.46} z={0.8} />
      <Wheel x={1.46} z={-0.8} />
      <Wheel x={-1.46} z={0.8} />
      <Wheel x={-1.46} z={-0.8} />

      {[0.28, -0.28].map((z) => (
        <mesh key={z} position={[-2.42, 0.315, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.045, 0.045, 0.06, 18]} />
          <meshStandardMaterial color="#3a3b40" metalness={1} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );

  if (reduced) return car;
  return (
    <Float speed={1.5} rotationIntensity={0.1} floatIntensity={0.14} floatingRange={[0, 0.03]}>
      {car}
    </Float>
  );
}

function WebGLFallback() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="https://images.pexels.com/photos/20484408/pexels-photo-20484408.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1600"
      alt="Aurelia Motors white Mercedes-AMG GT, studio photograph"
      className="h-full w-full object-cover"
    />
  );
}

class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <WebGLFallback /> : this.props.children;
  }
}

export function CarScene({ paint, onCreated }: { paint: string; onCreated?: () => void }) {
  const reduced = usePrefersReducedMotion();
  const tier = useDeviceTier();
  const finish = useMemo(() => PAINTS.find((p) => p.id === paint) ?? PAINTS[0], [paint]);

  return (
    <CanvasBoundary>
      <Canvas
        dpr={[1, tier.dprMax]}
        camera={{ position: [4.7, 1.5, 5.3], fov: 35 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
        onCreated={onCreated}
        aria-label="Interactive 3D model of an Aurelia Motors grand tourer"
      >
        <fog attach="fog" args={["#09090b", 12, 26]} />

        {/* Studio rig — key, cool rim, warm rim, soft ambient bounce */}
        <hemisphereLight args={["#c9d2de", "#0a0a0c", 0.35]} />
        <directionalLight position={[5, 6.5, 4]} intensity={0.95} color="#fff4e0" />
        <spotLight position={[-6.5, 3.4, -5]} angle={0.55} penumbra={1} intensity={190} color="#8fb0cc" />
        <spotLight position={[5.5, 2.2, -6]} angle={0.6} penumbra={1} intensity={120} color="#e8c884" />

        {/* Procedural studio environment — no external HDR dependency */}
        <Environment resolution={256} frames={1}>
          <color attach="background" args={["#09090b"]} />
          {/* Overhead softbox — the long highlight that reads as automotive */}
          <Lightformer form="rect" intensity={3.4} position={[0, 5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[7, 7, 1]} color="#fff6e8" />
          {/* Champagne warm strip */}
          <Lightformer form="rect" intensity={1.3} position={[-5, 1.5, -1]} rotation={[0, Math.PI / 2, 0]} scale={[6, 1.3, 1]} color="#D4AF37" />
          {/* Cool side fill */}
          <Lightformer form="rect" intensity={1.6} position={[5, 1.6, 1]} rotation={[0, -Math.PI / 2, 0]} scale={[6, 1.2, 1]} color="#dfe9f5" />
          {/* Rear rim strip */}
          <Lightformer form="rect" intensity={1.0} position={[0, 2.2, 6]} rotation={[0, Math.PI, 0]} scale={[8, 0.9, 1]} color="#ffffff" />
        </Environment>

        {/* Showroom floor — low-gloss, deep */}
        <mesh position={[0, -0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[7, 48]} />
          <meshStandardMaterial color="#0a0a0c" roughness={0.55} metalness={0.3} envMapIntensity={0.55} />
        </mesh>
        {/* Champagne stage ring */}
        <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.56, 3.585, 64]} />
          <meshBasicMaterial color="#D4AF37" toneMapped={false} transparent opacity={0.85} />
        </mesh>

        <ContactShadows
          position={[0, 0, 0]}
          opacity={0.62}
          scale={13}
          blur={tier.shadowBlur}
          resolution={tier.shadowRes}
          far={2.2}
          color="#000000"
        />

        <Car finish={finish} reduced={reduced} />

        <OrbitControls
          makeDefault
          target={[0, 0.52, 0]}
          autoRotate={!reduced}
          autoRotateSpeed={0.8}
          enablePan={false}
          enableZoom={false}
          minPolarAngle={0.92}
          maxPolarAngle={1.42}
        />
      </Canvas>
    </CanvasBoundary>
  );
}