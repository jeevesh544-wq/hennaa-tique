"use client";
import { useMemo, useRef } from "react";
import { Canvas, useFrame, type ThreeElements } from "@react-three/fiber";
import { ContactShadows, Environment, Float, Lightformer, Sparkles } from "@react-three/drei";
import * as THREE from "three";

/* ───────────────────────── textures (drawn once, no downloads) ───────────────────────── */

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Fresh henna paste: dark olive-brown with fine mottling. */
function usePasteTexture() {
  return useMemo(
    () =>
      canvasTexture(256, 256, (g) => {
        g.fillStyle = "#5b4220";
        g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 2200; i++) {
          const v = Math.random();
          g.fillStyle = v > 0.5 ? `rgba(120,92,40,${0.3 * v})` : `rgba(30,22,10,${0.35 * (1 - v)})`;
          g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 3);
        }
      }),
    [],
  );
}

/** Bump map for the cellophane: the diagonal seam where the film overlaps as it is rolled, plus faint crinkles. */
function useFilmBump() {
  return useMemo(() => {
    const tex = canvasTexture(
      512,
      512,
      (g) => {
        g.fillStyle = "#808080";
        g.fillRect(0, 0, 512, 512);
        g.strokeStyle = "#b8b8b8";
        g.lineWidth = 6;
        for (let k = -2; k < 4; k++) {
          g.beginPath();
          g.moveTo(0, k * 170 + 512);
          g.lineTo(512, k * 170);
          g.stroke();
        }
        for (let i = 0; i < 90; i++) {
          g.strokeStyle = `rgba(${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 255 : 0},128,0.06)`;
          g.lineWidth = 1 + Math.random() * 2;
          g.beginPath();
          const x = Math.random() * 512, y = Math.random() * 512;
          g.moveTo(x, y);
          g.lineTo(x + (Math.random() - 0.5) * 80, y + (Math.random() - 0.5) * 30);
          g.stroke();
        }
      },
      false,
    );
    if (tex) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }, []);
}

/** Matte paper label wrapped around the cone, printed with the brand name. */
function useLabelTexture() {
  return useMemo(() => {
    const tex = canvasTexture(1024, 160, (g) => {
      g.fillStyle = "#fbf3f6";
      g.fillRect(0, 0, 1024, 160);
      g.fillStyle = "#7A1452";
      g.fillRect(0, 0, 1024, 10);
      g.fillRect(0, 150, 1024, 10);
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (const x of [256, 768]) {
        g.fillStyle = "#7A1452";
        g.font = "italic 600 58px Georgia, serif";
        g.fillText("Hennaa Tique", x, 70);
        g.fillStyle = "#A8396A";
        g.font = "500 22px Helvetica, Arial, sans-serif";
        g.fillText("ORGANIC  HENNA  CONE", x, 118);
      }
    });
    if (tex) tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }, []);
}

/* ───────────────────────── henna cone ───────────────────────── */

const CONE_LEN = 3.4;
const coneRadius = (t: number) => 0.015 + Math.pow(t, 0.85) * 0.58; // t = 0 at the tip, 1 at the top

function lathe(radius: (t: number) => number, from = 0, to = 1, segments = 48) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = from + ((to - from) * i) / segments;
    pts.push(new THREE.Vector2(radius(t), -1.9 + t * CONE_LEN));
  }
  return new THREE.LatheGeometry(pts, 72);
}

function HennaCone(props: ThreeElements["group"]) {
  const paste = usePasteTexture();
  const bump = useFilmBump();
  const label = useLabelTexture();

  const { pasteGeo, filmGeo, labelGeo, crimpGeo } = useMemo(() => {
    // Paste fills the cone to ~88% of its length; the film runs the full length and gathers at the top.
    const pasteGeo = lathe((t) => coneRadius(t) * 0.93, 0.02, 0.88);
    const filmGeo = lathe(coneRadius, 0, 0.9);
    const labelGeo = new THREE.CylinderGeometry(coneRadius(0.82) * 1.01, coneRadius(0.66) * 1.01, CONE_LEN * 0.16, 72, 1, true);
    // Gathered, crimped cellophane closing the top.
    const crimpPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const r = coneRadius(0.9) * (1 - 0.82 * Math.sin((t * Math.PI) / 2)) + 0.02 * Math.sin(t * 40);
      crimpPts.push(new THREE.Vector2(Math.max(0.05, r), -1.9 + CONE_LEN * 0.9 + t * 0.42));
    }
    const crimpGeo = new THREE.LatheGeometry(crimpPts, 72);
    return { pasteGeo, filmGeo, labelGeo, crimpGeo };
  }, []);

  if (bump) bump.repeat.set(3, 2);

  return (
    <group {...props}>
      {/* henna paste */}
      <mesh geometry={pasteGeo}>
        <meshStandardMaterial map={paste ?? undefined} color="#ffffff" roughness={0.55} metalness={0} />
      </mesh>
      {/* clear cellophane wrap */}
      <mesh geometry={filmGeo} castShadow>
        <meshPhysicalMaterial
          color="#ffffff"
          transmission={0.96}
          thickness={0.04}
          ior={1.45}
          roughness={0.12}
          clearcoat={1}
          clearcoatRoughness={0.1}
          bumpMap={bump ?? undefined}
          bumpScale={0.6}
          transparent
          opacity={0.98}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* paper label */}
      <mesh geometry={labelGeo} position={[0, -1.9 + CONE_LEN * 0.74, 0]}>
        <meshStandardMaterial map={label ?? undefined} roughness={0.85} metalness={0} side={THREE.DoubleSide} />
      </mesh>
      {/* crimped top */}
      <mesh geometry={crimpGeo}>
        <meshPhysicalMaterial color="#ffffff" transmission={0.85} thickness={0.05} roughness={0.25} bumpMap={bump ?? undefined} bumpScale={1} transparent opacity={0.9} side={THREE.DoubleSide} />
      </mesh>
      {/* small paper tape holding the twist */}
      <mesh position={[0, -1.9 + CONE_LEN * 0.9 + 0.16, 0]}>
        <cylinderGeometry args={[0.2, 0.24, 0.12, 48, 1, true]} />
        <meshStandardMaterial color="#7A1452" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/* ───────────────────────── press-on nails ───────────────────────── */

function useNailGeometry(shape: "almond" | "square") {
  return useMemo(() => {
    const s = new THREE.Shape();
    if (shape === "almond") {
      s.moveTo(-0.3, -0.6);
      s.lineTo(-0.3, 0.12);
      s.bezierCurveTo(-0.3, 0.55, -0.1, 0.84, 0, 0.88);
      s.bezierCurveTo(0.1, 0.84, 0.3, 0.55, 0.3, 0.12);
      s.lineTo(0.3, -0.6);
      s.quadraticCurveTo(0, -0.74, -0.3, -0.6);
    } else {
      // soft square
      s.moveTo(-0.3, -0.6);
      s.lineTo(-0.3, 0.74);
      s.quadraticCurveTo(-0.3, 0.86, -0.18, 0.86);
      s.lineTo(0.18, 0.86);
      s.quadraticCurveTo(0.3, 0.86, 0.3, 0.74);
      s.lineTo(0.3, -0.6);
      s.quadraticCurveTo(0, -0.74, -0.3, -0.6);
    }
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 8, curveSegments: 48 });
    // Real nails curve across their width (C-curve) and arch gently along their length.
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      pos.setZ(i, pos.getZ(i) + Math.sqrt(Math.max(0, 0.36 - x * x)) * 0.55 - 0.33 - y * y * 0.06);
    }
    geo.computeVertexNormals();
    geo.center();
    return geo;
  }, [shape]);
}

/** Gradient for a French manicure: base colour with a soft white tip (UVs follow the nail outline). */
function useFrenchTexture(base: string) {
  return useMemo(() => {
    const tex = canvasTexture(32, 256, (g) => {
      const grad = g.createLinearGradient(0, 256, 0, 0);
      grad.addColorStop(0, base);
      grad.addColorStop(0.72, base);
      grad.addColorStop(0.78, "#fffdfb");
      grad.addColorStop(1, "#fffdfb");
      g.fillStyle = grad;
      g.fillRect(0, 0, 32, 256);
    });
    if (tex) {
      // ExtrudeGeometry UVs are the shape's x/y; map y from -0.74…0.88 onto the texture.
      tex.repeat.set(1 / 0.6, 1 / 1.62);
      tex.offset.set(0.5, 0.74 / 1.62);
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    return tex;
  }, [base]);
}

function Nail({ color, shape = "almond", french, shimmer, ...props }: { color: string; shape?: "almond" | "square"; french?: boolean; shimmer?: boolean } & ThreeElements["group"]) {
  const geo = useNailGeometry(shape);
  const tip = useFrenchTexture(color);
  return (
    <group {...props}>
      <mesh geometry={geo} castShadow>
        <meshPhysicalMaterial
          color={french ? "#ffffff" : color}
          map={french ? (tip ?? undefined) : undefined}
          roughness={shimmer ? 0.35 : 0.28}
          metalness={shimmer ? 0.35 : 0}
          clearcoat={1}
          clearcoatRoughness={0.06}
          sheen={shimmer ? 0.6 : 0}
          sheenColor="#ffffff"
        />
      </mesh>
    </group>
  );
}

/* ───────────────────────── motion ───────────────────────── */

function Rig({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (!ref.current) return;
    const { x, y } = state.pointer;
    ref.current.rotation.y = THREE.MathUtils.damp(ref.current.rotation.y, x * 0.3, 3, delta);
    ref.current.rotation.x = THREE.MathUtils.damp(ref.current.rotation.x, -y * 0.12, 3, delta);
  });
  return <group ref={ref}>{children}</group>;
}

function Spinner({ speed = 0.2, children }: { speed?: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.y += d * speed;
  });
  return <group ref={ref}>{children}</group>;
}

/* ───────────────────────── scene ───────────────────────── */

export default function HeroScene({ reduced = false }: { reduced?: boolean }) {
  const speed = reduced ? 0 : 1;
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 0.3, 9.4], fov: 35 }} gl={{ antialias: true, alpha: true, toneMappingExposure: 1.05 }}>
      {/* soft, neutral studio light */}
      <ambientLight intensity={0.55} color="#fff8f4" />
      <directionalLight position={[3, 6, 5]} intensity={1.6} color="#fff6ef" castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-5, 2, 3]} intensity={0.5} color="#fdeef4" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.2} color="#ffffff" position={[0, 5, -4]} scale={[10, 5, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#fff7f2" position={[-5, 1, 2]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1} color="#fdf0f5" position={[5, 0, 3]} rotation-y={-Math.PI / 2} scale={[4, 6, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#ffffff" position={[0, -4, 2]} rotation-x={-Math.PI / 2} scale={[8, 4, 1]} />
      </Environment>

      <Rig>
        <Float speed={1.2 * speed} rotationIntensity={0.35 * speed} floatIntensity={0.9 * speed}>
          <Spinner speed={0.2 * speed}>
            <HennaCone position={[-0.15, 0.05, 0]} rotation={[0.2, 0, -0.42]} scale={1.05} />
          </Spinner>
        </Float>

        <Float speed={1.6 * speed} rotationIntensity={0.6 * speed} floatIntensity={1 * speed}>
          <Nail color="#E9BDB3" french position={[1.55, 1.15, 0.6]} rotation={[0.25, -0.5, -0.35]} scale={0.85} />
        </Float>
        <Float speed={1.4 * speed} rotationIntensity={0.7 * speed} floatIntensity={0.9 * speed}>
          <Nail color="#7A1452" shape="square" position={[1.75, -0.6, -0.4]} rotation={[-0.2, 0.4, 0.3]} scale={0.78} />
        </Float>
        <Float speed={1.8 * speed} rotationIntensity={0.6 * speed} floatIntensity={0.9 * speed}>
          <Nail color="#E8A9B9" shimmer position={[-1.65, -0.95, 0.5]} rotation={[0.3, 0.6, 0.45]} scale={0.72} />
        </Float>
        <Float speed={1.3 * speed} rotationIntensity={0.6 * speed} floatIntensity={1 * speed}>
          <Nail color="#D9A398" shape="square" position={[-1.6, 1.35, -0.8]} rotation={[0.1, -0.3, -0.55]} scale={0.65} />
        </Float>
        <Float speed={1.5 * speed} rotationIntensity={0.7 * speed} floatIntensity={0.8 * speed}>
          <Nail color="#F3E7E2" position={[0.95, -1.7, 1.2]} rotation={[-0.4, 0.2, 0.85]} scale={0.55} />
        </Float>
      </Rig>

      <Sparkles count={24} scale={[8, 5, 3]} size={2} speed={0.25 * speed} color="#f3c9d8" opacity={0.55} />
      <ContactShadows position={[0, -2.4, 0]} opacity={0.22} scale={12} blur={3.2} far={4} color="#3A0827" />
    </Canvas>
  );
}
