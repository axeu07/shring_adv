"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Line, PerformanceMonitor } from "@react-three/drei";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { gsap } from "gsap";
import { project, TERRAIN_ASPECT, TERRAIN_META } from "./geo";
import type { PackageSummary } from "@/lib/content/format";
import type { Region, RegionId } from "@/data/regions";

/* World dimensions */
const WIDTH = 10;
const DEPTH = WIDTH * TERRAIN_ASPECT;
const V_EXAG = TERRAIN_META.verticalExaggeration; // world units per km of elevation (≈5.5× — reads as real relief, not spikes)
const SEG_X = 512; // ≈300k vertices for the silhouette; fine detail comes from the 4K normal map
const SEG_Z = Math.round(SEG_X * TERRAIN_ASPECT);

type HeightField = { data: Float32Array; w: number; h: number };

/** Decodes the 16-bit (R high, G low) elevation PNG produced by scripts/build-assets.mjs. */
function useHeightField(src: string) {
  const [field, setField] = useState<HeightField | null>(null);
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    img.onload = () => {
      if (!alive) return;
      const c = document.createElement("canvas");
      c.width = img.width; c.height = img.height;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, c.width, c.height).data;
      const data = new Float32Array(c.width * c.height);
      for (let i = 0; i < data.length; i++) data[i] = ((px[i * 4] * 256 + px[i * 4 + 1]) / 65535) * TERRAIN_META.maxElevation;
      setField({ data, w: c.width, h: c.height });
    };
    return () => { alive = false; };
  }, [src]);
  return field;
}

function sampleElevation(f: HeightField, u: number, v: number) {
  const x = Math.min(f.w - 1.001, Math.max(0, u * (f.w - 1)));
  const y = Math.min(f.h - 1.001, Math.max(0, v * (f.h - 1)));
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const a = f.data[iy * f.w + ix], b = f.data[iy * f.w + ix + 1];
  const c = f.data[(iy + 1) * f.w + ix], d = f.data[(iy + 1) * f.w + ix + 1];
  return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy;
}

const toWorld = (f: HeightField, lonlat: [number, number], lift = 0) => {
  const { u, v } = project(lonlat);
  return new THREE.Vector3((u - 0.5) * WIDTH, (sampleElevation(f, u, v) / 1000) * V_EXAG + lift, (v - 0.5) * DEPTH);
};

/** Soft rectangular vignette so the terrain dissolves into the section background. */
function makeEdgeFade() {
  const s = 256;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(s, s);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const ex = Math.min(x, s - 1 - x) / (s * 0.16), ey = Math.min(y, s - 1 - y) / (s * 0.16);
    const a = Math.max(0, Math.min(1, Math.min(ex, ey)));
    const v = Math.round(a * a * (3 - 2 * a) * 255);
    const i = (y * s + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

type TerrainTextures = { map: THREE.Texture; normalMap: THREE.Texture };

/** Loads the natural-colour and object-space normal textures built by scripts/build-assets.mjs. */
function useTerrainTextures() {
  const [tex, setTex] = useState<TerrainTextures | null>(null);
  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    const load = (url: string) => new Promise<THREE.Texture>((res, rej) => loader.load(url, res, undefined, rej));
    Promise.all([load("/terrain/color.webp"), load("/terrain/normal.webp")]).then(([map, normalMap]) => {
      map.colorSpace = THREE.SRGBColorSpace;
      normalMap.colorSpace = THREE.NoColorSpace;
      if (alive) setTex({ map, normalMap });
      else { map.dispose(); normalMap.dispose(); }
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  useEffect(() => () => { tex?.map.dispose(); tex?.normalMap.dispose(); }, [tex]);
  return tex;
}

function Terrain({ field, textures }: { field: HeightField; textures: TerrainTextures }) {
  const { gl } = useThree();
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(WIDTH, DEPTH, SEG_X, SEG_Z);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const col = i % (SEG_X + 1), row = Math.floor(i / (SEG_X + 1));
      pos.setY(i, (sampleElevation(field, col / SEG_X, row / SEG_Z) / 1000) * V_EXAG);
    }
    g.computeVertexNormals();
    return g;
  }, [field]);

  const alphaMap = useMemo(() => makeEdgeFade(), []);
  useEffect(() => {
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    textures.map.anisotropy = textures.normalMap.anisotropy = aniso;
    textures.map.needsUpdate = textures.normalMap.needsUpdate = true;
  }, [gl, textures]);

  useEffect(() => () => { geometry.dispose(); alphaMap.dispose(); }, [geometry, alphaMap]);

  return (
    <mesh geometry={geometry} receiveShadow={false}>
      <meshStandardMaterial
        map={textures.map}
        normalMap={textures.normalMap}
        normalMapType={THREE.ObjectSpaceNormalMap}
        alphaMap={alphaMap}
        transparent
        roughness={0.92}
        metalness={0}
      />
    </mesh>
  );
}

function Route({ field, points, animate }: { field: HeightField; points: [number, number][]; animate: boolean }) {
  const ref = useRef<{ material: THREE.Material & { dashOffset: number } } | null>(null);
  const pts = useMemo(() => {
    const out: THREE.Vector3[] = [];
    for (let i = 0; i < points.length - 1; i++) {
      for (let s = 0; s < 8; s++) {
        const t = s / 8;
        const a = points[i], b = points[i + 1];
        out.push(toWorld(field, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], 0.012));
      }
    }
    out.push(toWorld(field, points[points.length - 1], 0.012));
    return out;
  }, [field, points]);
  // Demand rendering: only the selected route keeps requesting frames for its dash animation.
  useFrame((state, dt) => { if (animate && ref.current) { ref.current.material.dashOffset -= dt * 0.04; state.invalidate(); } });
  return (
    <>
      <Line points={pts} color="#ffffff" lineWidth={4} transparent opacity={0.35} />
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <Line ref={ref as any} points={pts} color="#ff501c" lineWidth={2.4} dashed dashSize={0.02} gapSize={0.012} />
    </>
  );
}

const Marker = memo(function Marker({ field, exp, active, dimmed, onSelect }: { field: HeightField; exp: PackageSummary; active: boolean; dimmed: boolean; onSelect: (slug: string, region: RegionId) => void }) {
  const pos = useMemo(() => toWorld(field, exp.map.coords, 0.02), [field, exp.map.coords]);
  return (
    <Html position={pos} center zIndexRange={[20, 0]} style={{ pointerEvents: "auto" }}>
      <button
        type="button"
        onClick={() => onSelect(exp.slug, exp.region)}
        aria-label={`Show ${exp.title} on the map`}
        aria-pressed={active}
        className={`group relative flex items-center transition-opacity duration-500 ${dimmed ? "opacity-40 hover:opacity-100" : "opacity-100"}`}
      >
        <span className="relative grid h-5 w-5 place-items-center">
          <span className={`absolute inset-0 rounded-full bg-orange/40 ${active ? "animate-ping" : ""}`} />
          <span className={`relative rounded-full border-2 border-white bg-orange shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-all ${active ? "h-4 w-4" : "h-3 w-3"}`} />
        </span>
        <span
          className={`pointer-events-none absolute left-6 whitespace-nowrap rounded-full bg-charcoal/85 px-2.5 py-1 text-[0.72rem] font-medium text-white transition-all duration-300 ${
            active ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
          }`}
        >
          {exp.shortTitle}
        </span>
      </button>
    </Html>
  );
});

const OVERVIEW = { target: new THREE.Vector3(0, 0, 0.4), dist: 10.5 };

function CameraRig({ field, focus, started }: { field: HeightField; focus: { lonlat: [number, number]; zoom: number }; started: boolean }) {
  const { camera, size, invalidate } = useThree();
  const state = useRef({ tx: OVERVIEW.target.x, ty: 0, tz: OVERVIEW.target.z, d: OVERVIEW.dist });
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 });

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
      invalidate();
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [invalidate]);

  useEffect(() => {
    if (!started) return;
    const t = toWorld(field, focus.lonlat);
    // On narrow canvases pull back a little so the region still fits.
    const aspectBoost = size.width / size.height < 1.2 ? 1.3 : 1;
    const tw = gsap.to(state.current, { tx: t.x, ty: t.y * 0.6, tz: t.z, d: focus.zoom * aspectBoost, duration: 2.2, ease: "power3.inOut", onUpdate: invalidate });
    return () => { tw.kill(); };
  }, [field, focus, started, size.width, size.height, invalidate]);

  useFrame((_, dt) => {
    const s = state.current, p = pointer.current;
    p.sx += (p.x - p.sx) * Math.min(1, dt * 2);
    p.sy += (p.y - p.sy) * Math.min(1, dt * 2);
    const drift = s.d * 0.04;
    camera.position.set(s.tx + p.sx * drift, s.ty + s.d * 0.82 - p.sy * drift * 0.5, s.tz + s.d * 0.62);
    camera.lookAt(s.tx, s.ty, s.tz);
    // keep drawing only while the pointer drift is still settling
    if (Math.abs(p.x - p.sx) + Math.abs(p.y - p.sy) > 0.002) invalidate();
  });
  return null;
}

export type TerrainSceneProps = {
  experiences: PackageSummary[];
  region: Region;
  selected: string | null;
  active: boolean;
  onSelectExperience: (slug: string, region: RegionId) => void;
  onReady?: () => void;
  /** Called if a WebGL context can't be created — the parent falls back to the 2D map. */
  onFail?: () => void;
};

export default function TerrainScene({ experiences, region, selected, active, onSelectExperience, onReady, onFail }: TerrainSceneProps) {
  const field = useHeightField("/terrain/height.png");
  const textures = useTerrainTextures();
  const loaded = !!field && !!textures;
  // Cap resolution: never above 1.5× (and 1× once PerformanceMonitor sees frame drops).
  const [dpr, setDpr] = useState(() => Math.min(1.5, typeof window === "undefined" ? 1 : window.devicePixelRatio));
  const [started, setStarted] = useState(false);

  useEffect(() => { if (loaded) onReady?.(); }, [loaded, onReady]);
  useEffect(() => { if (active && loaded && !started) setStarted(true); }, [active, loaded, started]);

  const sel = experiences.find((e) => e.slug === selected);
  const focus = useMemo(
    () => (sel ? { lonlat: sel.map.coords, zoom: sel.map.route ? 1.5 : 1.9 } : { lonlat: region.focus, zoom: region.zoom }),
    [sel, region]
  );

  return (
    <Canvas
      frameloop={active ? "demand" : "never"}
      dpr={dpr}
      camera={{ fov: 32, near: 0.05, far: 60, position: [0, 9, 7] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-label="Interactive 3D relief map of northern India"
      fallback={null}
      onCreated={({ gl }) => { if (!gl.getContext()) onFail?.(); }}
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} />
      {/* Low, warm late-afternoon sun from the west-northwest + cool sky fill = natural relief shading */}
      <hemisphereLight args={["#dbe8f4", "#5a5642", 1.25]} />
      <directionalLight position={[-6, 4.2, -2.2]} intensity={2.6} color="#ffe6c4" />
      <directionalLight position={[4, 3, 5]} intensity={0.55} color="#b8cfe6" />
      {/* aerial perspective: distant ranges fade into a soft blue-green haze */}
      <fogExp2 attach="fog" args={["#5f7a78", 0.035]} />
      {field && textures && (
        <>
          <Terrain field={field} textures={textures} />
          {experiences.filter((e) => e.map.route).map((e) => (
            <Route key={e.slug} field={field} points={e.map.route!} animate={selected === e.slug} />
          ))}
          {experiences.map((e) => (
            <Marker
              key={e.slug}
              field={field}
              exp={e}
              active={selected === e.slug}
              dimmed={e.region !== region.id}
              onSelect={onSelectExperience}
            />
          ))}
          <CameraRig field={field} focus={focus} started={started} />
        </>
      )}
    </Canvas>
  );
}
