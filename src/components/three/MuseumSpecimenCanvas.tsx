"use client";

import React, { useMemo, useRef, useEffect, Suspense } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  Environment,
  Lightformer,
  ContactShadows,
  Center,
  useGLTF,
} from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

export type CameraPreset = "front" | "back" | "edge" | "detail" | "reset";

export interface Specimen3DProps {
  artifactType: "COIN_SILVER" | "COIN_BRONZE" | "BANKNOTE" | "GLB_MODEL" | "NONE";
  textureFrontUrl?: string | null;
  textureBackUrl?: string | null;
  textureFrontBump?: string | null;
  textureBackBump?: string | null;
  modelGlbUrl?: string | null;
  cameraPreset?: CameraPreset;
  cameraTrigger?: number;
  backgroundColor?: string;
  showPedestal?: boolean;
  scrollProgress?: number;
  allowZoom?: boolean;
  autoRotate?: boolean;
  reducedMotion?: boolean;
  isPaused?: boolean;
}

function createReededEdgeBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const reeds = 128;
    const step = canvas.width / reeds;
    for (let i = 0; i < reeds; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#EAEAEA" : "#282828";
      ctx.fillRect(i * step, 0, step * 0.55, canvas.height);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function MuseumPedestal({ isBanknote }: { isBanknote: boolean }) {
  return (
    <group position={[0, -1.48, 0]}>
      <mesh position={[0, -0.35, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.65, 1.78, 0.7, 64]} />
        <meshStandardMaterial color="#DCD4C5" roughness={0.92} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <cylinderGeometry args={[1.42, 1.46, 0.035, 64]} />
        <meshStandardMaterial color="#927849" roughness={0.38} metalness={0.78} />
      </mesh>
      <mesh position={[0, 0.045, 0]} receiveShadow>
        <cylinderGeometry args={[1.38, 1.38, 0.03, 64]} />
        <meshStandardMaterial color="#343C32" roughness={0.95} metalness={0.04} />
      </mesh>
      <mesh position={[0, 0.14, 0]} castShadow>
        <boxGeometry args={[isBanknote ? 1.1 : 0.62, 0.16, 0.18]} />
        <meshStandardMaterial color="#2A2B27" roughness={0.55} metalness={0.65} />
      </mesh>
      <mesh position={[isBanknote ? -0.46 : -0.24, 0.28, 0.06]} castShadow>
        <boxGeometry args={[0.04, 0.22, 0.04]} />
        <meshStandardMaterial color="#8A7145" roughness={0.4} metalness={0.8} />
      </mesh>
      <mesh position={[isBanknote ? 0.46 : 0.24, 0.28, 0.06]} castShadow>
        <boxGeometry args={[0.04, 0.22, 0.04]} />
        <meshStandardMaterial color="#8A7145" roughness={0.4} metalness={0.8} />
      </mesh>
    </group>
  );
}

function CoinArtifact({
  frontUrl,
  backUrl,
  frontBumpUrl,
  backBumpUrl,
  isBronze,
}: {
  frontUrl: string;
  backUrl: string;
  frontBumpUrl?: string | null;
  backBumpUrl?: string | null;
  isBronze: boolean;
}) {
  const urls = useMemo(
    () => [frontUrl, backUrl, frontBumpUrl || frontUrl, backBumpUrl || backUrl],
    [frontUrl, backUrl, frontBumpUrl, backBumpUrl]
  );

  const [frontTex, backTex, frontBump, backBump] = useLoader(
    THREE.TextureLoader,
    urls
  );

  useEffect(() => {
    frontTex.colorSpace = THREE.SRGBColorSpace;
    backTex.colorSpace = THREE.SRGBColorSpace;
    frontTex.anisotropy = 8;
    backTex.anisotropy = 8;
    frontTex.needsUpdate = true;
    backTex.needsUpdate = true;
  }, [frontTex, backTex]);

  const reedBump = useMemo(() => createReededEdgeBumpTexture(), []);
  useEffect(() => () => reedBump.dispose(), [reedBump]);

  const radius = 1.24;
  const thickness = 0.145;
  const rimColor = isBronze ? "#9C6E42" : "#B8B4AA";

  return (
    <group position={[0, 0.04, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, thickness, 96, 1, true]} />
        <meshStandardMaterial
          color={rimColor}
          metalness={isBronze ? 0.82 : 0.88}
          roughness={0.34}
          bumpMap={reedBump}
          bumpScale={0.025}
        />
      </mesh>
      <mesh position={[0, 0, thickness / 2]} castShadow>
        <torusGeometry args={[radius - 0.008, 0.016, 12, 96]} />
        <meshStandardMaterial color={rimColor} metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, -thickness / 2]} castShadow>
        <torusGeometry args={[radius - 0.008, 0.016, 12, 96]} />
        <meshStandardMaterial color={rimColor} metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, thickness / 2 + 0.002]} castShadow receiveShadow>
        <circleGeometry args={[radius - 0.006, 96]} />
        <meshStandardMaterial
          map={frontTex}
          bumpMap={frontBump}
          bumpScale={0.03}
          metalness={isBronze ? 0.56 : 0.46}
          roughness={isBronze ? 0.36 : 0.34}
        />
      </mesh>
      <mesh
        position={[0, 0, -(thickness / 2 + 0.002)]}
        rotation={[0, Math.PI, 0]}
        castShadow
        receiveShadow
      >
        <circleGeometry args={[radius - 0.006, 96]} />
        <meshStandardMaterial
          map={backTex}
          bumpMap={backBump}
          bumpScale={0.03}
          metalness={isBronze ? 0.56 : 0.46}
          roughness={isBronze ? 0.36 : 0.34}
        />
      </mesh>
    </group>
  );
}

function BanknoteArtifact({
  frontUrl,
  backUrl,
  frontBumpUrl,
  backBumpUrl,
}: {
  frontUrl: string;
  backUrl: string;
  frontBumpUrl?: string | null;
  backBumpUrl?: string | null;
}) {
  const urls = useMemo(
    () => [frontUrl, backUrl, frontBumpUrl || frontUrl, backBumpUrl || backUrl],
    [frontUrl, backUrl, frontBumpUrl, backBumpUrl]
  );

  const [frontTex, backTex, frontBump, backBump] = useLoader(
    THREE.TextureLoader,
    urls
  );

  useEffect(() => {
    frontTex.colorSpace = THREE.SRGBColorSpace;
    backTex.colorSpace = THREE.SRGBColorSpace;
    frontTex.anisotropy = 8;
    backTex.anisotropy = 8;
  }, [frontTex, backTex]);

  const width = 2.86;
  const height = 1.52;
  const depth = 0.018;

  return (
    <group position={[0, -0.02, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color="#DFD8C8" roughness={0.9} metalness={0.0} />
      </mesh>
      <mesh position={[0, 0, depth / 2 + 0.001]} castShadow receiveShadow>
        <planeGeometry args={[width - 0.01, height - 0.01]} />
        <meshStandardMaterial
          map={frontTex}
          bumpMap={frontBump}
          bumpScale={0.008}
          roughness={0.84}
          metalness={0.02}
        />
      </mesh>
      <mesh
        position={[0, 0, -(depth / 2 + 0.001)]}
        rotation={[0, Math.PI, 0]}
        castShadow
        receiveShadow
      >
        <planeGeometry args={[width - 0.01, height - 0.01]} />
        <meshStandardMaterial
          map={backTex}
          bumpMap={backBump}
          bumpScale={0.008}
          roughness={0.84}
          metalness={0.02}
        />
      </mesh>
    </group>
  );
}

function GlbArtifact({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return (
    <Center position={[0, 0, 0]}>
      <primitive object={scene} scale={1.5} />
    </Center>
  );
}

function CameraPresetController({
  preset,
  trigger,
  isBanknote,
  controlsRef,
  reducedMotion,
}: {
  preset: CameraPreset;
  trigger: number;
  isBanknote: boolean;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  reducedMotion: boolean;
}) {
  const { camera, size } = useThree();
  const targetSpherical = useRef<THREE.Spherical | null>(null);
  const currentSpherical = useRef(new THREE.Spherical());
  const animating = useRef(false);

  const aspect = size.width / Math.max(size.height, 1);
  // Guarantee full specimen framing with generous breathing room even in narrow portrait panels
  const aspectMultiplier = Math.max(1, 1.18 / Math.max(aspect, 0.58));
  const baseDist = (isBanknote ? 5.15 : 4.75) * aspectMultiplier;

  useEffect(() => {
    let radius = baseDist;
    let theta = 0; // azimuth (0 = front +Z, Math.PI = back -Z, Math.PI/2 = edge +X)
    let phi = Math.PI * 0.48; // polar angle from +Y

    switch (preset) {
      case "back":
        theta = Math.PI;
        phi = Math.PI * 0.48;
        radius = baseDist;
        break;
      case "edge":
        theta = Math.PI * 0.46;
        phi = Math.PI * 0.47;
        radius = baseDist * 0.96;
        break;
      case "detail":
        theta = 0.14;
        phi = Math.PI * 0.46;
        radius = baseDist * 0.78;
        break;
      case "reset":
        theta = 0.18;
        phi = Math.PI * 0.46;
        radius = baseDist;
        break;
      case "front":
      default:
        theta = 0;
        phi = Math.PI * 0.48;
        radius = baseDist;
        break;
    }

    const desired = new THREE.Spherical(radius, phi, theta);

    if (reducedMotion) {
      camera.position.setFromSpherical(desired);
      camera.lookAt(0, 0, 0);
      controlsRef.current?.target.set(0, 0, 0);
      controlsRef.current?.update();
      animating.current = false;
      return;
    }

    currentSpherical.current.setFromVector3(camera.position);
    targetSpherical.current = desired;
    animating.current = true;
  }, [preset, trigger, baseDist, camera, controlsRef, reducedMotion]);

  useFrame((_, delta) => {
    if (!animating.current || !targetSpherical.current) return;
    const dt = Math.min(delta, 0.05);
    const alpha = 1 - Math.exp(-6.5 * dt);

    const cur = currentSpherical.current;
    const tgt = targetSpherical.current;

    // Shortest-path angular wrap for smooth 180-degree orbital rotation around the rim
    let dTheta = tgt.theta - cur.theta;
    while (dTheta > Math.PI) dTheta -= Math.PI * 2;
    while (dTheta < -Math.PI) dTheta += Math.PI * 2;

    cur.theta += dTheta * alpha;
    cur.phi += (tgt.phi - cur.phi) * alpha;
    cur.radius += (tgt.radius - cur.radius) * alpha;

    camera.position.setFromSpherical(cur);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(new THREE.Vector3(0, 0, 0), alpha);
      controlsRef.current.update();
    } else {
      camera.lookAt(0, 0, 0);
    }

    if (
      Math.abs(dTheta) < 0.008 &&
      Math.abs(tgt.phi - cur.phi) < 0.008 &&
      Math.abs(tgt.radius - cur.radius) < 0.02
    ) {
      camera.position.setFromSpherical(tgt);
      controlsRef.current?.update();
      animating.current = false;
    }
  });

  return null;
}

function AnimatedExhibitionRig({
  children,
  scrollProgress = 0,
  autoRotate = true,
  reducedMotion = false,
  transitionKey,
}: {
  children: React.ReactNode;
  scrollProgress?: number;
  autoRotate?: boolean;
  reducedMotion?: boolean;
  transitionKey: string;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const entryScale = useRef(reducedMotion ? 1 : 0.92);
  const { pointer, camera } = useThree();

  useEffect(() => {
    if (!reducedMotion) {
      entryScale.current = 0.92;
    }
  }, [transitionKey, reducedMotion]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (groupRef.current) {
      entryScale.current = THREE.MathUtils.lerp(entryScale.current, 1, dt * 6);
      groupRef.current.scale.setScalar(entryScale.current);

      if (autoRotate && !reducedMotion) {
        groupRef.current.rotation.y += dt * 0.22;
      }

      const targetX = reducedMotion ? 0 : pointer.y * 0.06;
      const targetZ = reducedMotion ? 0 : -pointer.x * 0.035;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetX,
        dt * 3
      );
      groupRef.current.rotation.z = THREE.MathUtils.lerp(
        groupRef.current.rotation.z,
        targetZ,
        dt * 3
      );
    }

    if (scrollProgress > 0) {
      const targetCamY = 0.25 + scrollProgress * 0.4;
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, dt * 4);
    }
  });

  return <group ref={groupRef}>{children}</group>;
}

export default function MuseumSpecimenCanvas(props: Specimen3DProps) {
  const {
    artifactType,
    textureFrontUrl,
    textureBackUrl,
    textureFrontBump,
    textureBackBump,
    modelGlbUrl,
    cameraPreset = "front",
    cameraTrigger = 0,
    backgroundColor = "#E6E0D3",
    showPedestal = true,
    scrollProgress = 0,
    allowZoom = true,
    autoRotate = true,
    reducedMotion = false,
    isPaused = false,
  } = props;

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const isBanknote = artifactType === "BANKNOTE";
  const transitionKey = `${artifactType}-${textureFrontUrl}-${modelGlbUrl}`;

  return (
    <Canvas
      shadows
      frameloop={isPaused ? "never" : "always"}
      dpr={[1, 2]}
      camera={{ position: [0.22, 0.24, isBanknote ? 5.6 : 5.2], fov: 35 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.03,
      }}
      style={{ width: "100%", height: "100%", background: backgroundColor }}
    >
      <color attach="background" args={[backgroundColor]} />

      {/* Museum Studio Lighting */}
      <hemisphereLight args={["#FAF7EE", "#8A7B64", 0.92]} />
      <directionalLight
        position={[3.8, 5.2, 4.4]}
        intensity={2.05}
        color="#FFF9EC"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <directionalLight
        position={[-3.5, 2.2, -3.2]}
        intensity={0.95}
        color="#E9DEC8"
      />
      <directionalLight position={[0.4, -1.2, 3.0]} intensity={0.45} color="#F3F0E8" />

      <Environment resolution={128}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#FFFDF7"
          position={[0, 5, 3]}
          scale={[6, 3, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#EFE6D5"
          position={[-5, 2, 2]}
          scale={[4, 4, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#F5F1E6"
          position={[5, 1, -2]}
          scale={[4, 3, 1]}
          target={[0, 0, 0]}
        />
      </Environment>

      <Suspense fallback={null}>
        <AnimatedExhibitionRig
          scrollProgress={scrollProgress}
          autoRotate={autoRotate}
          reducedMotion={reducedMotion}
          transitionKey={transitionKey}
        >
          {artifactType === "GLB_MODEL" && modelGlbUrl ? (
            <GlbArtifact url={modelGlbUrl} />
          ) : isBanknote && textureFrontUrl ? (
            <BanknoteArtifact
              frontUrl={textureFrontUrl}
              backUrl={textureBackUrl || textureFrontUrl}
              frontBumpUrl={textureFrontBump}
              backBumpUrl={textureBackBump}
            />
          ) : textureFrontUrl ? (
            <CoinArtifact
              frontUrl={textureFrontUrl}
              backUrl={textureBackUrl || textureFrontUrl}
              frontBumpUrl={textureFrontBump}
              backBumpUrl={textureBackBump}
              isBronze={artifactType === "COIN_BRONZE"}
            />
          ) : null}
        </AnimatedExhibitionRig>
        {showPedestal && <MuseumPedestal isBanknote={isBanknote} />}
      </Suspense>

      <ContactShadows
        position={[0, showPedestal ? -1.44 : -1.42, 0]}
        opacity={0.32}
        scale={6}
        blur={2.1}
        far={2.6}
        color="#22231F"
      />

      <CameraPresetController
        preset={cameraPreset}
        trigger={cameraTrigger}
        isBanknote={isBanknote}
        controlsRef={controlsRef}
        reducedMotion={reducedMotion}
      />

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom={allowZoom}
        minDistance={2.8}
        maxDistance={8.5}
        minPolarAngle={Math.PI * 0.22}
        maxPolarAngle={Math.PI * 0.72}
        dampingFactor={0.07}
        enableDamping
      />
    </Canvas>
  );
}
