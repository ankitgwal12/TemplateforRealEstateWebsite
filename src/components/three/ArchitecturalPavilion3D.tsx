import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { ChevronDown, ChevronUp, RotateCcw, Layers, Sun, Eye } from 'lucide-react';
import { createArchitecturalTextures } from './proceduralTextures';
import { detectSoftwareWebGL } from './Scene3D';
import { usePrefersReducedMotion } from '../../hooks/useScrollAnimation';
import { LUXURY_IMAGES } from '../../assets/luxuryImages';

export type FinishPreset = 'travertine' | 'obsidian' | 'limestone';
export type LightingPreset = 'golden' | 'daylight' | 'nocturne';
export type CameraPreset = 'hero' | 'plan' | 'elevation';

interface ArchitecturalPavilion3DProps {
  scrollProgressRef: React.MutableRefObject<number>;
}

const FINISH_CONFIG: Record<
  FinishPreset,
  {
    label: string;
    swatch: string;
    slab: string;
    plinth: string;
    metal: string;
    core: string;
    glass: string;
    water: string;
  }
> = {
  travertine: {
    label: 'Travertine & Brass',
    swatch: '#D8CDB8',
    slab: '#E5DDD0',
    plinth: '#32302C',
    metal: '#C2A068',
    core: '#3B3630',
    glass: '#9AB8C2',
    water: '#1F6A78',
  },
  obsidian: {
    label: 'Obsidian & Titanium',
    swatch: '#2C2F36',
    slab: '#2A2D34',
    plinth: '#16181C',
    metal: '#B4BBC4',
    core: '#1D2026',
    glass: '#6B889E',
    water: '#16455E',
  },
  limestone: {
    label: 'Limestone & Bronze',
    swatch: '#C2B29C',
    slab: '#DFD9CE',
    plinth: '#4A433B',
    metal: '#8F6B46',
    core: '#473E34',
    glass: '#96ADA6',
    water: '#1D5E62',
  },
};

const LIGHTING_CONFIG: Record<
  LightingPreset,
  {
    label: string;
    bg: string;
    fog: string;
    keyColor: string;
    keyIntensity: number;
    keyPos: [number, number, number];
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    rimColor: string;
    rimIntensity: number;
    interiorGlow: number;
  }
> = {
  golden: {
    label: 'Golden',
    bg: '#101012',
    fog: '#101012',
    keyColor: '#FFD8A8',
    keyIntensity: 2.9,
    keyPos: [7.5, 9, 6.5],
    hemiSky: '#7C93B5',
    hemiGround: '#3E3328',
    hemiIntensity: 0.72,
    rimColor: '#B99A68',
    rimIntensity: 1.5,
    interiorGlow: 1.6,
  },
  daylight: {
    label: 'Daylight',
    bg: '#191C21',
    fog: '#191C21',
    keyColor: '#FFF6E8',
    keyIntensity: 3.1,
    keyPos: [6, 12, 5],
    hemiSky: '#BDD4F2',
    hemiGround: '#4A4945',
    hemiIntensity: 0.95,
    rimColor: '#C5DAFA',
    rimIntensity: 1.2,
    interiorGlow: 0.75,
  },
  nocturne: {
    label: 'Nocturne',
    bg: '#090A0D',
    fog: '#090A0D',
    keyColor: '#A8C2E8',
    keyIntensity: 1.55,
    keyPos: [-7, 8, 6],
    hemiSky: '#3A4F78',
    hemiGround: '#1D1813',
    hemiIntensity: 0.48,
    rimColor: '#D4B47A',
    rimIntensity: 1.65,
    interiorGlow: 2.6,
  },
};

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { pos: [6.4, 3.6, 7.2], target: [0, 1.3, 0] },
  plan: { pos: [0.01, 10.6, 3.4], target: [0, 0.8, 0] },
  elevation: { pos: [8.8, 1.85, 0.2], target: [0, 1.35, 0] },
};

// Module-scope reusable math helpers (zero GC inside useFrame)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _dummy = new THREE.Object3D();

interface SceneProps {
  finish: FinishPreset;
  lighting: LightingPreset;
  manualExplode: number;
  scrollProgressRef: React.MutableRefObject<number>;
  cameraPreset: CameraPreset;
  cameraRequestId: number;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
}

const PavilionScene: React.FC<SceneProps> = ({
  finish,
  lighting,
  manualExplode,
  scrollProgressRef,
  cameraPreset,
  cameraRequestId,
  isSoftwareGl,
  reducedMotion,
}) => {
  const { gl, camera, pointer, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const level2Ref = useRef<THREE.Group | null>(null);
  const roofDeckRef = useRef<THREE.Group | null>(null);
  const canopyRef = useRef<THREE.Group | null>(null);
  const louversRef = useRef<THREE.InstancedMesh | null>(null);
  const motesRef = useRef<THREE.InstancedMesh | null>(null);

  const explodeCurrentRef = useRef(0);
  const transitioningRef = useRef(false);
  const lastRequestIdRef = useRef(cameraRequestId);

  const palette = FINISH_CONFIG[finish];
  const lights = LIGHTING_CONFIG[lighting];

  const textures = useMemo(
    () => createArchitecturalTextures(gl.capabilities.getMaxAnisotropy()),
    [gl]
  );

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  const cameraPresetRef = useRef(cameraPreset);
  cameraPresetRef.current = cameraPreset;
  const aspect = size.width / Math.max(1, size.height);
  const mobileScale = aspect < 0.85 ? 1.52 : aspect < 1.15 ? 1.24 : 1;

  // Responsive framing on initial mount & viewport orientation switches only
  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPresetRef.current];
    _camTargetPos.set(preset.pos[0], preset.pos[1], preset.pos[2]).multiplyScalar(mobileScale);
    camera.position.copy(_camTargetPos);
    camera.updateProjectionMatrix();
    controlsRef.current?.update();
  }, [mobileScale, camera]);

  // Trigger camera preset transition when user selects a preset button
  useEffect(() => {
    if (cameraRequestId !== lastRequestIdRef.current) {
      lastRequestIdRef.current = cameraRequestId;
      transitioningRef.current = true;
    }
  }, [cameraRequestId]);

  // Place 28 vertical solar louver fins via InstancedMesh
  const louverCount = 28;
  useEffect(() => {
    const mesh = louversRef.current;
    if (!mesh) return;
    let idx = 0;
    // Front-right facade louver screen
    for (let i = 0; i < 16; i++) {
      _dummy.position.set(-1.35 + i * 0.22, 0.56, 1.38);
      _dummy.rotation.set(0, Math.PI * 0.08, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      mesh.setMatrixAt(idx++, _dummy.matrix);
    }
    // Side facade architectural fins
    for (let i = 0; i < 12; i++) {
      _dummy.position.set(2.38, 0.56, -1.25 + i * 0.22);
      _dummy.rotation.set(0, Math.PI / 2 - 0.14, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      mesh.setMatrixAt(idx++, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);

  // Pre-seed subtle floating dust / light motes via InstancedMesh
  const moteData = useMemo(() => {
    const count = 42;
    const data = new Array(count).fill(0).map((_, i) => ({
      x: Math.sin(i * 1.93) * 4.4,
      y: 0.6 + ((i * 0.47) % 3.4),
      z: Math.cos(i * 2.41) * 4.1,
      speed: 0.22 + (i % 7) * 0.06,
      phase: i * 0.8,
      scale: 0.018 + (i % 4) * 0.006,
    }));
    return data;
  }, []);

  // Static frame initialization for motes so bounding sphere is crisp
  useEffect(() => {
    const mesh = motesRef.current;
    if (!mesh) return;
    moteData.forEach((m, i) => {
      _dummy.position.set(m.x, m.y, m.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(m.scale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [moteData]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(0.05, rawDelta);
    const t = state.clock.elapsedTime;

    // 1. Subtle architectural water ripple drift
    textures.waterNormal.offset.x = t * 0.025;
    textures.waterNormal.offset.y = t * 0.018;

    // 2. Combine manual explode slider with subtle scroll-driven architectural reveal
    const sp = scrollProgressRef.current;
    const scrollExplode = sp > 0.22 && sp < 0.78 ? Math.sin(((sp - 0.22) / 0.56) * Math.PI) * 0.58 : 0;
    const targetExplode = Math.min(1, Math.max(manualExplode, scrollExplode));
    explodeCurrentRef.current = THREE.MathUtils.damp(
      explodeCurrentRef.current,
      targetExplode,
      4.5,
      delta
    );
    const e = explodeCurrentRef.current;

    if (level2Ref.current) {
      level2Ref.current.position.y = THREE.MathUtils.damp(
        level2Ref.current.position.y,
        1.06 + e * 0.88,
        5,
        delta
      );
    }
    if (roofDeckRef.current) {
      roofDeckRef.current.position.y = THREE.MathUtils.damp(
        roofDeckRef.current.position.y,
        2.12 + e * 1.85,
        5,
        delta
      );
    }
    if (canopyRef.current) {
      canopyRef.current.position.y = THREE.MathUtils.damp(
        canopyRef.current.position.y,
        2.96 + e * 2.65,
        5,
        delta
      );
    }

    // 3. Gentle floating breath, scroll rotation & subtle pointer sway on the root architectural group
    if (rootGroupRef.current) {
      const floatY = reducedMotion ? 0 : Math.sin(t * 0.72) * 0.055;
      const targetRotY = -0.32 + (sp - 0.5) * 0.55 + (reducedMotion ? 0 : pointer.x * 0.14);
      const targetRotX = reducedMotion ? 0 : pointer.y * 0.04;
      rootGroupRef.current.position.y = THREE.MathUtils.damp(
        rootGroupRef.current.position.y,
        floatY,
        2.4,
        delta
      );
      rootGroupRef.current.rotation.y = THREE.MathUtils.damp(
        rootGroupRef.current.rotation.y,
        targetRotY,
        2.6,
        delta
      );
      rootGroupRef.current.rotation.x = THREE.MathUtils.damp(
        rootGroupRef.current.rotation.x,
        targetRotX,
        2.6,
        delta
      );
    }

    // 4. Slow ambient mote drift (skipped on software WebGL or reduced motion)
    if (motesRef.current && !isSoftwareGl && !reducedMotion) {
      for (let i = 0; i < moteData.length; i++) {
        const m = moteData[i];
        _dummy.position.set(
          m.x + Math.sin(t * m.speed + m.phase) * 0.18,
          m.y + Math.cos(t * m.speed * 0.8 + m.phase) * 0.15,
          m.z
        );
        _dummy.scale.setScalar(m.scale);
        _dummy.updateMatrix();
        motesRef.current.setMatrixAt(i, _dummy.matrix);
      }
      motesRef.current.instanceMatrix.needsUpdate = true;
    }

    // 5. Damped camera preset glide (cancels on arrival or user drag)
    if (transitioningRef.current && controlsRef.current) {
      const preset = CAMERA_PRESETS[cameraPreset];
      _camTargetPos.set(preset.pos[0], preset.pos[1], preset.pos[2]).multiplyScalar(mobileScale);
      _camTargetLook.set(preset.target[0], preset.target[1], preset.target[2]);
      camera.position.lerp(_camTargetPos, 1 - Math.exp(-5 * delta));
      controlsRef.current.target.lerp(_camTargetLook, 1 - Math.exp(-5 * delta));
      controlsRef.current.update();
      if (camera.position.distanceTo(_camTargetPos) < 0.03) {
        camera.position.copy(_camTargetPos);
        controlsRef.current.target.copy(_camTargetLook);
        controlsRef.current.update();
        transitioningRef.current = false;
      }
    }
  });

  // Ground-floor structural colonnade column coordinates
  const columnPositions: [number, number][] = [
    [-2.7, -1.65],
    [-2.7, 1.65],
    [-0.9, 1.65],
    [1.1, 1.65],
    [2.7, 1.65],
    [2.7, -1.65],
  ];

  return (
    <>
      <color attach="background" args={[lights.bg]} />
      <fog attach="fog" args={[lights.fog, 14, 30]} />

      {/* Zero-404 procedural studio softbox reflections for brushed metal & glass */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#FFF3DF"
          scale={[10, 4, 1]}
          position={[5, 6, 4]}
          rotation={[-Math.PI / 4, Math.PI / 4, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#B5CBE6"
          scale={[10, 5, 1]}
          position={[-6, 4, -4]}
          rotation={[0, Math.PI / 3, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.0}
          color="#C9A86C"
          scale={8}
          position={[0, 10, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Balanced 3-Point Warm/Cool Studio Rig */}
      <hemisphereLight args={[lights.hemiSky, lights.hemiGround, lights.hemiIntensity]} />
      <directionalLight
        color={lights.keyColor}
        intensity={lights.keyIntensity}
        position={lights.keyPos}
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6.5}
        shadow-camera-right={6.5}
        shadow-camera-top={6.5}
        shadow-camera-bottom={-6.5}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <directionalLight
        color={lights.rimColor}
        intensity={lights.rimIntensity}
        position={[-6, 4.5, -7]}
      />

      {/* Composite Architectural Pavilion (12+ distinct parts, grounded flush at y = 0) */}
      <group ref={rootGroupRef} position={[0, -0.35, 0]}>
        {/* Part 1: Stepped Architectural Plinth Base */}
        <mesh position={[0, 0.11, 0]} receiveShadow castShadow={!isSoftwareGl}>
          <boxGeometry args={[7.2, 0.22, 5.2]} />
          <meshStandardMaterial
            color={palette.plinth}
            roughness={0.86}
            metalness={0.08}
          />
        </mesh>

        {/* Part 2: Primary Raised Travertine Courtyard Terrace */}
        <mesh position={[0, 0.28, 0]} receiveShadow castShadow={!isSoftwareGl}>
          <boxGeometry args={[6.4, 0.12, 4.4]} />
          <meshStandardMaterial
            map={textures.stoneMap}
            roughnessMap={textures.stoneRoughness}
            color={palette.slab}
            roughness={0.78}
            metalness={0.04}
          />
        </mesh>

        {/* Part 3: Ground-Floor Courtyard Reflection Pool */}
        <mesh position={[-1.4, 0.348, 1.55]} receiveShadow>
          <boxGeometry args={[2.9, 0.025, 0.92]} />
          <meshPhysicalMaterial
            color={palette.water}
            roughness={0.08}
            metalness={0.18}
            clearcoat={1}
            clearcoatRoughness={0.06}
            bumpMap={textures.waterNormal}
            bumpScale={0.015}
          />
        </mesh>

        {/* Part 4: Ground-Floor Structural Brushed Metal Colonnade */}
        {columnPositions.map(([cx, cz], i) => (
          <mesh key={i} position={[cx, 0.85, cz]} castShadow={!isSoftwareGl} receiveShadow>
            <cylinderGeometry args={[0.055, 0.055, 1.04, 16]} />
            <meshStandardMaterial
              color={palette.metal}
              roughnessMap={textures.metalRoughness}
              roughness={0.28}
              metalness={0.92}
            />
          </mesh>
        ))}

        {/* Part 5: Ground-Floor Recessed Core & Illuminated Gallery Interior */}
        <mesh position={[-0.65, 0.83, -0.35]} castShadow={!isSoftwareGl} receiveShadow>
          <boxGeometry args={[3.4, 0.98, 2.3]} />
          <meshStandardMaterial color={palette.core} roughness={0.68} metalness={0.12} />
        </mesh>
        {/* Warm recessed interior cove lighting wall */}
        <mesh position={[0.45, 0.82, -0.2]}>
          <boxGeometry args={[2.4, 0.72, 1.55]} />
          <meshStandardMaterial
            color="#FFF0D4"
            emissive="#F4C782"
            emissiveIntensity={lights.interiorGlow}
            roughness={0.5}
          />
        </mesh>

        {/* Part 6: Ground-Floor Wraparound Curtain Wall Glazing */}
        <mesh position={[0.15, 0.84, 0.1]} renderOrder={2}>
          <boxGeometry args={[5.1, 0.98, 2.95]} />
          <meshPhysicalMaterial
            color={palette.glass}
            transparent
            opacity={isSoftwareGl ? 0.34 : 0.28}
            roughness={0.06}
            metalness={0.08}
            ior={1.52}
            clearcoat={1}
            depthWrite={false}
          />
        </mesh>

        {/* LEVEL 2 GROUP (separates upward smoothly on scroll / explode slider) */}
        <group ref={level2Ref} position={[0, 1.06, 0]}>
          {/* Part 7: Cantilevered Mid-Level Architectural Floor Slab */}
          <mesh position={[0.25, 0.28, 0.15]} castShadow={!isSoftwareGl} receiveShadow>
            <boxGeometry args={[6.15, 0.16, 3.85]} />
            <meshStandardMaterial
              map={textures.stoneMap}
              roughnessMap={textures.stoneRoughness}
              color={palette.slab}
              roughness={0.72}
              metalness={0.05}
            />
          </mesh>
          {/* Metallic chamfer edge fascia trim */}
          <mesh position={[0.25, 0.28, 2.09]}>
            <boxGeometry args={[6.18, 0.045, 0.035]} />
            <meshStandardMaterial
              color={palette.metal}
              roughness={0.22}
              metalness={0.94}
            />
          </mesh>

          {/* Part 8: Level 2 Vertical Brushed-Brass Solar Louver Fins (InstancedMesh) */}
          <instancedMesh
            ref={louversRef}
            args={[undefined, undefined, louverCount]}
            castShadow={!isSoftwareGl}
          >
            <boxGeometry args={[0.042, 0.98, 0.18]} />
            <meshStandardMaterial
              color={palette.metal}
              roughnessMap={textures.metalRoughness}
              roughness={0.26}
              metalness={0.92}
            />
          </instancedMesh>

          {/* Level 2 recessed penthouse suite volume */}
          <mesh position={[-0.35, 0.85, -0.25]} castShadow={!isSoftwareGl} receiveShadow>
            <boxGeometry args={[4.4, 0.96, 2.4]} />
            <meshStandardMaterial color={palette.core} roughness={0.62} metalness={0.14} />
          </mesh>
          {/* Warm Level 2 living pavilion glow */}
          <mesh position={[0.35, 0.84, -0.1]}>
            <boxGeometry args={[3.5, 0.72, 1.75]} />
            <meshStandardMaterial
              color="#FFEED1"
              emissive="#EBB96E"
              emissiveIntensity={lights.interiorGlow * 0.92}
              roughness={0.5}
            />
          </mesh>
          {/* Level 2 perimeter glazing */}
          <mesh position={[0.1, 0.85, 0.05]} renderOrder={3}>
            <boxGeometry args={[5.0, 0.95, 2.9]} />
            <meshPhysicalMaterial
              color={palette.glass}
              transparent
              opacity={isSoftwareGl ? 0.3 : 0.25}
              roughness={0.05}
              metalness={0.1}
              clearcoat={1}
              depthWrite={false}
            />
          </mesh>
        </group>

        {/* ROOFTOP SKY DECK GROUP */}
        <group ref={roofDeckRef} position={[0, 2.12, 0]}>
          {/* Part 9: Cantilevered Rooftop Terrace Slab */}
          <mesh position={[-0.1, 0.32, -0.05]} castShadow={!isSoftwareGl} receiveShadow>
            <boxGeometry args={[5.9, 0.16, 3.65]} />
            <meshStandardMaterial
              map={textures.stoneMap}
              roughnessMap={textures.stoneRoughness}
              color={palette.slab}
              roughness={0.74}
              metalness={0.04}
            />
          </mesh>
          <mesh position={[-0.1, 0.32, 1.79]}>
            <boxGeometry args={[5.92, 0.045, 0.035]} />
            <meshStandardMaterial color={palette.metal} roughness={0.22} metalness={0.94} />
          </mesh>

          {/* Part 10: Rooftop Infinity Plunge Pool */}
          <mesh position={[1.15, 0.425, 0.65]}>
            <boxGeometry args={[2.55, 0.06, 1.4]} />
            <meshPhysicalMaterial
              color={palette.water}
              roughness={0.06}
              metalness={0.2}
              clearcoat={1}
              bumpMap={textures.waterNormal}
              bumpScale={0.02}
            />
          </mesh>

          {/* Part 11: Glass Balcony Balustrade Parapet */}
          <mesh position={[-0.1, 0.56, 1.72]} renderOrder={4}>
            <boxGeometry args={[5.72, 0.32, 0.035]} />
            <meshPhysicalMaterial
              color={palette.glass}
              transparent
              opacity={0.35}
              roughness={0.06}
              depthWrite={false}
            />
          </mesh>

          {/* Architectural sky-lounge sculptural block */}
          <mesh position={[-1.45, 0.72, -0.55]} castShadow={!isSoftwareGl} receiveShadow>
            <boxGeometry args={[2.1, 0.64, 1.65]} />
            <meshStandardMaterial color={palette.core} roughness={0.58} metalness={0.18} />
          </mesh>
        </group>

        {/* FLOATING TOP CANOPY GROUP */}
        <group ref={canopyRef} position={[0, 2.96, 0]}>
          {/* Part 12: Cantilevered Floating Pergola Canopy */}
          <mesh position={[-0.35, 0.25, -0.25]} castShadow={!isSoftwareGl}>
            <boxGeometry args={[4.45, 0.1, 2.65]} />
            <meshStandardMaterial
              color={palette.plinth}
              roughness={0.42}
              metalness={0.55}
            />
          </mesh>
          {/* Thin brushed-gold halo rim accent beneath canopy */}
          <mesh position={[-0.35, 0.195, -0.25]}>
            <boxGeometry args={[4.2, 0.018, 2.4]} />
            <meshStandardMaterial
              color={palette.metal}
              emissive={palette.metal}
              emissiveIntensity={lights.interiorGlow * 0.32}
              roughness={0.25}
              metalness={0.9}
            />
          </mesh>
        </group>

        {/* Soft Ground Contact Shadow Plane */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
          <planeGeometry args={[10.8, 8.2]} />
          <meshBasicMaterial
            map={textures.contactShadow}
            transparent
            opacity={0.78}
            depthWrite={false}
          />
        </mesh>

        {/* Architectural Ambient Dust / Sunlight Motes (InstancedMesh) */}
        <instancedMesh
          ref={motesRef}
          args={[undefined, undefined, moteData.length]}
          frustumCulled={false}
        >
          <sphereGeometry args={[1, 6, 6]} />
          <meshBasicMaterial color="#D8BE8C" transparent opacity={0.42} depthWrite={false} />
        </instancedMesh>
      </group>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableZoom={false}
        enableDamping={!isSoftwareGl}
        dampingFactor={0.055}
        minPolarAngle={Math.PI * 0.14}
        maxPolarAngle={Math.PI * 0.48}
        onStart={() => {
          transitioningRef.current = false;
        }}
      />
    </>
  );
};

export const ArchitecturalPavilion3D: React.FC<ArchitecturalPavilion3DProps> = ({
  scrollProgressRef,
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const [isSoftwareGl] = useState(() => detectSoftwareWebGL());
  const [contextLost, setContextLost] = useState(false);
  const [finish, setFinish] = useState<FinishPreset>('travertine');
  const [lighting, setLighting] = useState<LightingPreset>('golden');
  const [manualExplode, setManualExplode] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [cameraRequestId, setCameraRequestId] = useState(0);
  const [dockOpen, setDockOpen] = useState(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h' && document.activeElement?.tagName !== 'INPUT') {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraRequestId((n) => n + 1);
  };

  const handleReset = () => {
    setFinish('travertine');
    setLighting('golden');
    setManualExplode(0);
    handleCameraPreset('hero');
  };

  if (contextLost) {
    return (
      <div className="relative w-full h-full flex items-center justify-center bg-[#101012] overflow-hidden">
        <img
          src={LUXURY_IMAGES.heroMansion}
          alt="Aurelia architectural residence preview"
          className="w-full h-full object-cover opacity-55"
        />
        <div className="relative z-10 text-center px-6">
          <p className="text-sm text-white/85 mb-3">
            Interactive 3D view paused while graphics context resets.
          </p>
          <button
            type="button"
            onClick={() => setContextLost(false)}
            className="px-5 py-2.5 bg-[#B99A68] text-[#171717] text-xs font-semibold uppercase tracking-[0.08em] rounded-[4px] cursor-pointer"
          >
            Reload 3D Scene
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Unobstructed 3D Canvas Viewport */}
      <Canvas
        shadows={isSoftwareGl ? { enabled: false, type: THREE.PCFShadowMap } : 'percentage'}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        camera={{ position: CAMERA_PRESETS.hero.pos, fov: 36, near: 0.1, far: 60 }}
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
        <PavilionScene
          finish={finish}
          lighting={lighting}
          manualExplode={manualExplode}
          scrollProgressRef={scrollProgressRef}
          cameraPreset={cameraPreset}
          cameraRequestId={cameraRequestId}
          isSoftwareGl={isSoftwareGl}
          reducedMotion={reducedMotion}
        />
      </Canvas>

      {/* Subtle Top-Left Hint (static typography, zero pulsating dots) */}
      <div className="pointer-events-none absolute top-5 left-6 z-10 hidden sm:flex items-center gap-3 text-[11px] text-white/60 tracking-[0.06em]">
        <span>Drag to orbit</span>
        <span aria-hidden="true">·</span>
        <span>Scroll to separate levels</span>
        <span aria-hidden="true">·</span>
        <span>Press H to hide controls</span>
      </div>

      {/* Unified Collapsible Bottom Control Dock (solid rgba backing — zero backdrop-blur over WebGL) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(920px,94vw)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-t-[8px] border border-b-0 border-white/15 text-[11px] font-medium text-white/80 hover:text-white transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(18, 18, 22, 0.9)' }}
          aria-expanded={dockOpen}
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
        </button>

        {dockOpen && (
          <div
            className="w-full border border-white/15 rounded-[10px] px-4 py-3 sm:px-5 sm:py-3.5 flex flex-wrap items-center justify-between gap-4 text-white"
            style={{ backgroundColor: 'rgba(16, 16, 20, 0.92)' }}
          >
            {/* Finish Swatches */}
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] text-white/55 whitespace-nowrap">Finish</span>
              <div className="flex items-center gap-2">
                {(Object.keys(FINISH_CONFIG) as FinishPreset[]).map((key) => {
                  const active = finish === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      title={FINISH_CONFIG[key].label}
                      aria-label={FINISH_CONFIG[key].label}
                      onClick={() => setFinish(key)}
                      className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                        active ? 'border-[#B99A68] scale-110' : 'border-white/25 hover:scale-105'
                      }`}
                      style={{ backgroundColor: FINISH_CONFIG[key].swatch }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Exploded View Slider */}
            <label className="flex items-center gap-2.5 min-w-[160px] flex-1 max-w-[230px]">
              <Layers className="w-3.5 h-3.5 text-[#B99A68] shrink-0" aria-hidden="true" />
              <span className="text-[11px] text-white/55 whitespace-nowrap">Explode</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(manualExplode * 100)}
                onChange={(e) => setManualExplode(Number(e.target.value) / 100)}
                className="studio-slider flex-1"
                aria-label="Exploded architectural level separation"
              />
              <span className="font-console-mono text-[11px] text-white/75 w-8 text-right tabular-nums">
                {Math.round(manualExplode * 100)}%
              </span>
            </label>

            {/* Lighting Mood */}
            <div className="flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5 text-[#B99A68] shrink-0 mr-1" aria-hidden="true" />
              {(Object.keys(LIGHTING_CONFIG) as LightingPreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setLighting(key)}
                  className={`px-2.5 py-1 text-[11px] rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                    lighting === key
                      ? 'bg-[#B99A68] text-[#171717] font-semibold'
                      : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {LIGHTING_CONFIG[key].label}
                </button>
              ))}
            </div>

            {/* Camera Views + Reset */}
            <div className="flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-[#B99A68] shrink-0 mr-1" aria-hidden="true" />
              {(
                [
                  { id: 'hero', label: '3/4' },
                  { id: 'plan', label: 'Plan' },
                  { id: 'elevation', label: 'Side' },
                ] as const
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => handleCameraPreset(cam.id)}
                  className={`px-2.5 py-1 text-[11px] rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                    cameraPreset === cam.id
                      ? 'bg-white text-[#171717] font-semibold'
                      : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
              <button
                type="button"
                onClick={handleReset}
                title="Reset view"
                aria-label="Reset 3D view"
                className="p-1.5 rounded-[4px] text-white/65 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ArchitecturalPavilion3D;
