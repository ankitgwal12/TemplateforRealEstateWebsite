import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';

/**
 * Reliable software WebGL probe (SwiftShader, llvmpipe, WARP) based on renderer string.
 * Used solely for rendering-cost tuning (DPR, shadows, AA, damping) so scene composition stays identical.
 */
export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

class SceneErrorBoundary extends React.Component<
  { fallback?: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback?: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="w-full h-full flex items-center justify-center bg-[#101012] text-white/70 text-xs px-6 text-center">
            Interactive 3D preview is unavailable in this browser environment.
          </div>
        )
      );
    }
    return this.props.children;
  }
}

/**
 * Responsive camera rig that pulls camera distance smoothly back on portrait/narrow viewports
 * so 3D subjects stay framed on both 390px phones and wide desktop screens.
 */
const ResponsiveCameraRig: React.FC<{
  basePosition: [number, number, number];
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}> = ({ basePosition, controlsRef }) => {
  const { camera, size } = useThree();
  const baseVec = useMemo(() => new THREE.Vector3(...basePosition), [basePosition]);

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const scaleFactor = aspect < 0.85 ? 1.48 : aspect < 1.15 ? 1.24 : 1;
    camera.position.copy(baseVec).multiplyScalar(scaleFactor);
    camera.updateProjectionMatrix();
    controlsRef.current?.update();
  }, [baseVec, camera, size.width, size.height, controlsRef]);

  return null;
};

/**
 * Original procedural architectural monolith shown whenever no custom child/GLTF model is passed.
 * Built from composite stone plinths, chamfered bronze frame, suspended glass-core prism,
 * and floating motion synchronized with pointer sway and optional scroll progress.
 */
const ArchitecturalMonolithFallback: React.FC<{
  scrollProgressRef?: React.MutableRefObject<number>;
  floating: boolean;
  reducedMotion: boolean;
}> = ({ scrollProgressRef, floating, reducedMotion }) => {
  const groupRef = useRef<THREE.Group | null>(null);
  const ringRef = useRef<THREE.Mesh | null>(null);
  const coreRef = useRef<THREE.Mesh | null>(null);
  const { pointer } = useThree();

  useFrame((state, rawDelta) => {
    const delta = Math.min(0.05, rawDelta);
    const t = state.clock.elapsedTime;
    const sp = scrollProgressRef?.current ?? 0.5;

    if (groupRef.current) {
      const floatY = floating && !reducedMotion ? Math.sin(t * 0.9) * 0.08 : 0;
      const targetRotY = (sp - 0.5) * 1.1 + pointer.x * 0.35 + (reducedMotion ? 0 : t * 0.14);
      const targetRotX = pointer.y * 0.12;
      groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, floatY, 3.2, delta);
      groupRef.current.rotation.y = THREE.MathUtils.damp(groupRef.current.rotation.y, targetRotY, 3.2, delta);
      groupRef.current.rotation.x = THREE.MathUtils.damp(groupRef.current.rotation.x, targetRotX, 3.2, delta);
    }

    if (ringRef.current && !reducedMotion) {
      ringRef.current.rotation.z = t * 0.22;
      ringRef.current.rotation.x = Math.PI * 0.42 + Math.sin(t * 0.5) * 0.08;
    }

    if (coreRef.current && !reducedMotion) {
      coreRef.current.rotation.y = -t * 0.25;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {/* Grounded Travertine Base Plinth */}
      <mesh position={[0, -0.78, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.3, 0.18, 2.3]} />
        <meshStandardMaterial color="#D8CDB8" roughness={0.68} metalness={0.05} />
      </mesh>
      <mesh position={[0, -0.62, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 0.14, 1.65]} />
        <meshStandardMaterial color="#2A2825" roughness={0.55} metalness={0.2} />
      </mesh>

      {/* Architectural Brass Frame Ring */}
      <mesh ref={ringRef} position={[0, 0.22, 0]} castShadow>
        <torusGeometry args={[1.05, 0.032, 20, 72]} />
        <meshStandardMaterial color="#C2A068" roughness={0.22} metalness={0.92} />
      </mesh>

      {/* Suspended Sculptural Architectural Prism */}
      <mesh ref={coreRef} position={[0, 0.22, 0]} castShadow receiveShadow>
        <octahedronGeometry args={[0.62, 0]} />
        <meshPhysicalMaterial
          color="#1D1F23"
          roughness={0.18}
          metalness={0.35}
          clearcoat={0.9}
          clearcoatRoughness={0.12}
        />
      </mesh>

      {/* Subtle Ground Contact Shadow Disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.875, 0]} receiveShadow>
        <circleGeometry args={[1.8, 48]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.28} depthWrite={false} />
      </mesh>
    </group>
  );
};

export interface Scene3DProps {
  /** Custom 3D scene children (e.g. a GLTF/GLB primitive or procedural group). Defaults to ArchitecturalMonolithFallback. */
  children?: React.ReactNode;
  /** Wrapper class name controlling viewport dimensions (default h-[420px]). */
  className?: string;
  /** Optional scroll progress ref (0..1) passed to the fallback monolith for scroll-driven rotation. */
  scrollProgressRef?: React.MutableRefObject<number>;
  /** Initial desktop camera position (automatically scaled back on portrait mobile screens). */
  cameraPosition?: [number, number, number];
  /** Vertical field of view (default 36). */
  fov?: number;
  /** Enable interactive OrbitControls rotation (default true). */
  interactive?: boolean;
  /** Enable gentle floating animation on the default monolith object (default true). */
  floating?: boolean;
  /** Scene background color matching the luxury dark studio palette. */
  backgroundColor?: string;
  /** Fallback node rendered if WebGL fails or context is lost. */
  fallback?: React.ReactNode;
}

/**
 * Reusable React Three Fiber + Drei 3D Scene container.
 * - Realistic 3-point lighting + procedural Environment reflections (zero external HDRI 404s)
 * - Software WebGL cost guard & WebGL context-loss recovery
 * - Responsive camera distance for desktop & mobile viewports
 * - Live prefers-reduced-motion support
 * - Ready to host GLB/GLTF models or procedural Three.js assemblies
 */
export const Scene3D: React.FC<Scene3DProps> = ({
  children,
  className = 'w-full h-[420px] sm:h-[520px]',
  scrollProgressRef,
  cameraPosition = [4.2, 2.4, 4.8],
  fov = 36,
  interactive = true,
  floating = true,
  backgroundColor = '#101012',
  fallback,
}) => {
  const [isSoftwareGl] = useState(() => detectSoftwareWebGL());
  const [contextLost, setContextLost] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (contextLost) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        {fallback ?? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-[#101012] text-white/80 text-xs px-6 text-center">
            <p>Interactive 3D view paused while graphics context resets.</p>
            <button
              type="button"
              onClick={() => setContextLost(false)}
              className="px-4 py-2 bg-[#B99A68] text-[#171717] font-semibold uppercase tracking-[0.08em] rounded-[4px] cursor-pointer"
            >
              Reload 3D Scene
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <SceneErrorBoundary fallback={fallback}>
      <div className={`relative overflow-hidden ${className}`} style={{ backgroundColor }}>
        <Canvas
          shadows={isSoftwareGl ? { enabled: false, type: THREE.PCFShadowMap } : 'percentage'}
          dpr={isSoftwareGl ? 1 : [1, 2]}
          camera={{ position: cameraPosition, fov, near: 0.1, far: 60 }}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
            const canvas = gl.domElement;
            canvas.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
            canvas.addEventListener('webglcontextrestored', () => {
              setContextLost(false);
            });
          }}
        >
          <color attach="background" args={[backgroundColor]} />
          <fog attach="fog" args={[backgroundColor, 9, 22]} />

          {/* Procedural studio lighting & warm/cool contrast */}
          <hemisphereLight args={['#8CA4C8', '#3B3024', 0.78]} />
          <directionalLight
            position={[5.5, 7.5, 5]}
            intensity={2.7}
            color="#FFD9A8"
            castShadow={!isSoftwareGl}
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0005}
            shadow-normalBias={0.02}
          />
          <directionalLight position={[-5, 3, -4]} intensity={1.15} color="#B99A68" />

          <Environment resolution={256} frames={1} environmentIntensity={0.8}>
            <Lightformer
              form="rect"
              intensity={2.2}
              position={[0, 6, 3]}
              rotation={[Math.PI / 2.2, 0, 0]}
              scale={[8, 4, 1]}
              color="#FFF0D8"
            />
            <Lightformer
              form="ring"
              intensity={1.4}
              position={[-6, 3, -2]}
              rotation={[0, Math.PI / 2, 0]}
              scale={6}
              color="#8CAAD4"
            />
          </Environment>

          <ResponsiveCameraRig basePosition={cameraPosition} controlsRef={controlsRef} />

          <Suspense fallback={null}>
            {children ?? (
              <ArchitecturalMonolithFallback
                scrollProgressRef={scrollProgressRef}
                floating={floating}
                reducedMotion={reducedMotion}
              />
            )}
          </Suspense>

          {interactive && (
            <OrbitControls
              ref={controlsRef}
              makeDefault
              enablePan={false}
              enableZoom={false}
              enableDamping={!isSoftwareGl}
              dampingFactor={0.055}
              minPolarAngle={Math.PI * 0.16}
              maxPolarAngle={Math.PI * 0.48}
            />
          )}
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
};

export default Scene3D;
