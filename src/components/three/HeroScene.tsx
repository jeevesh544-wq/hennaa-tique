"use client";
import { useMemo, useRef } from "react";
import { Canvas, useFrame, type ThreeElements } from "@react-three/fiber";
import { ContactShadows, Environment, Float, Lightformer, Sparkles } from "@react-three/drei";
import * as THREE from "three";

/** Procedural mehndi pattern painted onto the henna cone wrap. */
function useMehndiTexture() {
  return useMemo(() => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d")!;
    const grad = g.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, "#5E0F3F");
    grad.addColorStop(0.5, "#9A2A6B");
    grad.addColorStop(1, "#5E0F3F");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#F9D7E5";
    g.lineWidth = 3;
    for (let row = 0; row < 6; row++) {
      const y = 40 + row * 85;
      for (let col = 0; col < 5; col++) {
        const x = 50 + col * 105 + (row % 2) * 50;
        g.beginPath();
        g.arc(x, y, 18, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        g.arc(x, y, 6, 0, Math.PI * 2);
        g.fillStyle = "#F9D7E5";
        g.fill();
        for (let p = 0; p < 8; p++) {
          const a = (p / 8) * Math.PI * 2;
          g.beginPath();
          g.ellipse(x + Math.cos(a) * 30, y + Math.sin(a) * 30, 9, 4, a, 0, Math.PI * 2);
          g.stroke();
        }
      }
      g.beginPath();
      g.moveTo(0, y + 42);
      for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + 42 + Math.sin(x / 16) * 5);
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, []);
}

function HennaCone(props: ThreeElements["group"]) {
  const tex = useMehndiTexture();
  const geometry = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const r = 0.02 + Math.pow(t, 0.9) * 0.62;
      pts.push(new THREE.Vector2(r, -1.9 + t * 3.4));
    }
    return new THREE.LatheGeometry(pts, 64);
  }, []);
  return (
    <group {...props}>
      <mesh geometry={geometry} castShadow>
        <meshPhysicalMaterial map={tex ?? undefined} color="#ffffff" roughness={0.35} clearcoat={0.8} clearcoatRoughness={0.25} sheen={0.4} sheenColor="#F9D7E5" />
      </mesh>
      {/* rose-gold band */}
      <mesh position={[0, 1.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.63, 0.07, 24, 96]} />
        <meshStandardMaterial color="#E59AB8" metalness={1} roughness={0.18} />
      </mesh>
      {/* cellophane twist */}
      <mesh position={[0, 1.7, 0]}>
        <coneGeometry args={[0.6, 0.6, 48, 1, true]} />
        <meshPhysicalMaterial color="#FFF0F6" transmission={0.7} thickness={0.2} roughness={0.15} transparent opacity={0.65} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.47, 0.025, 16, 96]} />
        <meshStandardMaterial color="#F9D7E5" metalness={0.9} roughness={0.25} />
      </mesh>
    </group>
  );
}

function useNailGeometry(shape: "almond" | "coffin") {
  return useMemo(() => {
    const s = new THREE.Shape();
    if (shape === "almond") {
      s.moveTo(-0.32, -0.55);
      s.lineTo(-0.32, 0.1);
      s.bezierCurveTo(-0.32, 0.55, -0.12, 0.82, 0, 0.86);
      s.bezierCurveTo(0.12, 0.82, 0.32, 0.55, 0.32, 0.1);
      s.lineTo(0.32, -0.55);
      s.quadraticCurveTo(0, -0.72, -0.32, -0.55);
    } else {
      s.moveTo(-0.32, -0.55);
      s.lineTo(-0.2, 0.86);
      s.lineTo(0.2, 0.86);
      s.lineTo(0.32, -0.55);
      s.quadraticCurveTo(0, -0.72, -0.32, -0.55);
    }
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 6, curveSegments: 32 });
    // Curve the nail across its width like a real nail plate.
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, pos.getZ(i) - x * x * 0.9);
    }
    geo.computeVertexNormals();
    geo.center();
    return geo;
  }, [shape]);
}

function Nail({ color, metal = 0, shape = "almond", tip, ...props }: { color: string; metal?: number; shape?: "almond" | "coffin"; tip?: boolean } & ThreeElements["group"]) {
  const geo = useNailGeometry(shape);
  return (
    <group {...props}>
      <mesh geometry={geo} castShadow>
        <meshPhysicalMaterial color={color} metalness={metal} roughness={metal ? 0.15 : 0.22} clearcoat={1} clearcoatRoughness={0.05} iridescence={metal ? 0 : 0.25} />
      </mesh>
      {tip && (
        <mesh position={[0, 0.62, 0.035]} scale={[0.85, 0.35, 1]} geometry={geo}>
          <meshStandardMaterial color="#E59AB8" metalness={1} roughness={0.12} />
        </mesh>
      )}
    </group>
  );
}

function Rig({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (!ref.current) return;
    const { x, y } = state.pointer;
    ref.current.rotation.y = THREE.MathUtils.damp(ref.current.rotation.y, x * 0.35, 3, delta);
    ref.current.rotation.x = THREE.MathUtils.damp(ref.current.rotation.x, -y * 0.15, 3, delta);
  });
  return <group ref={ref}>{children}</group>;
}

function Spinner({ speed = 0.25, children }: { speed?: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.y += d * speed;
  });
  return <group ref={ref}>{children}</group>;
}

export default function HeroScene({ reduced = false }: { reduced?: boolean }) {
  const speed = reduced ? 0 : 1;
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 0.3, 8], fov: 35 }} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 6, 5]} intensity={2.2} color="#FFF1F6" castShadow />
      <spotLight position={[-6, 4, 3]} angle={0.5} penumbra={1} intensity={60} color="#E26C9C" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={3} color="#FFF2F7" position={[0, 5, -5]} scale={[10, 4, 1]} />
        <Lightformer form="ring" intensity={2} color="#E26C9C" position={[-5, 1, 2]} scale={3} />
        <Lightformer form="rect" intensity={1.5} color="#F9E9F0" position={[5, 0, 3]} scale={[4, 8, 1]} />
      </Environment>

      <Rig>
        <Float speed={1.4 * speed} rotationIntensity={0.5 * speed} floatIntensity={1.2 * speed}>
          <Spinner speed={0.25 * speed}>
            <HennaCone position={[-0.2, 0.1, 0]} rotation={[0.25, 0, -0.45]} scale={1.05} />
          </Spinner>
        </Float>

        <Float speed={2 * speed} rotationIntensity={1 * speed} floatIntensity={1.5 * speed}>
          <Nail color="#F2B6CC" tip position={[1.9, 1.1, 0.6]} rotation={[0.2, -0.5, -0.4]} scale={0.95} />
        </Float>
        <Float speed={1.7 * speed} rotationIntensity={1.2 * speed} floatIntensity={1.3 * speed}>
          <Nail color="#7A1452" shape="coffin" position={[2.3, -0.7, -0.4]} rotation={[-0.2, 0.4, 0.3]} scale={0.85} />
        </Float>
        <Float speed={2.2 * speed} rotationIntensity={1 * speed} floatIntensity={1.2 * speed}>
          <Nail color="#E59AB8" metal={1} position={[-2.2, -0.9, 0.5]} rotation={[0.3, 0.6, 0.5]} scale={0.8} />
        </Float>
        <Float speed={1.5 * speed} rotationIntensity={0.9 * speed} floatIntensity={1.4 * speed}>
          <Nail color="#4A1236" shape="coffin" position={[-2.0, 1.4, -0.8]} rotation={[0.1, -0.3, -0.6]} scale={0.7} />
        </Float>
        <Float speed={1.9 * speed} rotationIntensity={1.1 * speed} floatIntensity={1 * speed}>
          <Nail color="#FBE6EE" tip position={[1.1, -1.6, 1.2]} rotation={[-0.4, 0.2, 0.9]} scale={0.6} />
        </Float>
      </Rig>

      <Sparkles count={70} scale={[8, 5, 3]} size={3} speed={0.35 * speed} color="#E26C9C" opacity={0.9} />
      <ContactShadows position={[0, -2.4, 0]} opacity={0.35} scale={12} blur={2.8} far={4} color="#7A1452" />
    </Canvas>
  );
}
