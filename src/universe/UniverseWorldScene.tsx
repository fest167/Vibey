import { lazy, Suspense, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import type { WorldId } from '../types';
import { VibeyMaster3D } from './VibeyMaster3D';
import { InteractiveMissionObject, PortalGate, WorldSkyDome } from './WorldShared';
import {
  UNIVERSE_WORLDS,
  WORLD_MISSIONS,
  type VibeyAnimState,
  type WorldCollider,
  type WorldMission,
  type WorldPortal,
} from './universeData';

const LazyDigitalDimension = lazy(() => import('./worlds/DigitalDimension'));
const LazyHumanityWorld = lazy(() => import('./worlds/HumanityWorld'));
const LazyLifestyleGalaxy = lazy(() => import('./worlds/LifestyleGalaxy'));
const LazyKnowledgeKingdom = lazy(() => import('./worlds/KnowledgeKingdom'));
const LazyRelationshipRealm = lazy(() => import('./worlds/RelationshipRealm'));

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface UniverseInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  run: boolean;
  jumpRequested: boolean;
  joyX: number;
  joyY: number;
  gestureAnim: 'none' | 'wave' | 'sit';
}

interface UniverseWorldSceneProps {
  worldId: WorldId;
  unlockedWorlds: WorldId[];
  completedMissions: string[];
  quality: GraphicsQuality;
  isMl: boolean;
  inputRef: MutableRefObject<UniverseInputState>;
  nearMissionId: string | null;
  nearPortalId: string | null;
  onNearChange: (missionId: string | null, portalId: string | null) => void;
  onSelectMission: (mission: WorldMission) => void;
  onEnterPortal: (portal: WorldPortal) => void;
  interactTick: number;
}

const PLAYER_RADIUS = 0.68;

function resolveHorizontalCollisions(
  x: number,
  y: number,
  z: number,
  colliders: WorldCollider[],
  boundsRadius: number
): { x: number; z: number; floorY: number } {
  let px = x;
  let pz = z;
  let floorY = 0;

  for (const c of colliders) {
    if (c.type === 'box') {
      const dx = px - c.x;
      const dz = pz - c.z;
      const insideX = Math.abs(dx) <= c.rx + PLAYER_RADIUS * 0.4;
      const insideZ = Math.abs(dz) <= c.rz + PLAYER_RADIUS * 0.4;

      if (c.topY !== undefined && insideX && insideZ && y >= c.topY - 0.55) {
        if (c.topY > floorY) floorY = c.topY;
        continue;
      }

      if (y < c.height - 0.15) {
        const clampedX = Math.max(c.x - c.rx, Math.min(c.x + c.rx, px));
        const clampedZ = Math.max(c.z - c.rz, Math.min(c.z + c.rz, pz));
        const distX = px - clampedX;
        const distZ = pz - clampedZ;
        const distSq = distX * distX + distZ * distZ;
        if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
          if (distSq > 1e-6) {
            const dist = Math.sqrt(distSq);
            const push = PLAYER_RADIUS - dist;
            px += (distX / dist) * push;
            pz += (distZ / dist) * push;
          } else {
            const penX = c.rx + PLAYER_RADIUS - Math.abs(dx);
            const penZ = c.rz + PLAYER_RADIUS - Math.abs(dz);
            if (penX < penZ) {
              px += dx >= 0 ? penX : -penX;
            } else {
              pz += dz >= 0 ? penZ : -penZ;
            }
          }
        }
      }
    } else {
      const dx = px - c.x;
      const dz = pz - c.z;
      const minR = c.rx + PLAYER_RADIUS;
      const distSq = dx * dx + dz * dz;
      if (y < c.height - 0.15 && distSq < minR * minR) {
        const dist = Math.max(0.001, Math.sqrt(distSq));
        const push = minR - dist;
        px += (dx / dist) * push;
        pz += (dz / dist) * push;
      }
    }
  }

  // World circular boundary
  const rSq = px * px + pz * pz;
  const maxR = boundsRadius - 1.5;
  if (rSq > maxR * maxR) {
    const r = Math.sqrt(rSq);
    px = (px / r) * maxR;
    pz = (pz / r) * maxR;
  }

  return { x: px, z: pz, floorY };
}

function PlayerRig({
  worldId,
  inputRef,
  missions,
  portals,
  quality,
  onNearChange,
  interactTick,
  onSelectMission,
  onEnterPortal,
}: {
  worldId: WorldId;
  inputRef: MutableRefObject<UniverseInputState>;
  missions: WorldMission[];
  portals: WorldPortal[];
  quality: GraphicsQuality;
  onNearChange: (missionId: string | null, portalId: string | null) => void;
  interactTick: number;
  onSelectMission: (mission: WorldMission) => void;
  onEnterPortal: (portal: WorldPortal) => void;
}) {
  const world = UNIVERSE_WORLDS[worldId];
  const playerGroupRef = useRef<THREE.Group>(null);
  const posRef = useRef(new THREE.Vector3(...world.spawn));
  const velYRef = useRef(0);
  const groundedRef = useRef(true);
  const yawRef = useRef(0);
  const camYawRef = useRef(0);
  const camPitchRef = useRef(0.38);
  const camDistRef = useRef(8.2);
  const animStateRef = useRef<VibeyAnimState>('idle');
  const interactBoostRef = useRef(0);
  const lastNearRef = useRef<{ m: string | null; p: string | null }>({ m: null, p: null });
  const prevInteractTickRef = useRef(interactTick);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const camTargetRef = useRef(new THREE.Vector3());

  const { camera, gl } = useThree();

  // Reset player position when switching worlds
  useEffect(() => {
    const spawn = UNIVERSE_WORLDS[worldId].spawn;
    posRef.current.set(spawn[0], spawn[1], spawn[2]);
    velYRef.current = 0;
    groundedRef.current = true;
    yawRef.current = 0;
    camYawRef.current = 0;
    lastNearRef.current = { m: null, p: null };
    onNearChange(null, null);
  }, [worldId, onNearChange]);

  // Trigger interact animation pulse when user presses E / Interact
  useEffect(() => {
    if (interactTick !== prevInteractTickRef.current) {
      prevInteractTickRef.current = interactTick;
      interactBoostRef.current = 0.65;
      const nearM = missions.find((m) => m.id === lastNearRef.current.m);
      if (nearM) {
        onSelectMission(nearM);
        return;
      }
      const nearP = portals.find((p) => p.id === lastNearRef.current.p);
      if (nearP) {
        onEnterPortal(nearP);
      }
    }
  }, [interactTick, missions, portals, onSelectMission, onEnterPortal]);

  // Mouse / touch camera rotation + scroll zoom on canvas
  useEffect(() => {
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      draggingRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      camYawRef.current -= dx * 0.0075;
      camPitchRef.current = THREE.MathUtils.clamp(camPitchRef.current + dy * 0.0055, 0.14, 1.05);
    };
    const onPointerUp = () => {
      draggingRef.current = false;
    };
    const onWheel = (e: WheelEvent) => {
      camDistRef.current = THREE.MathUtils.clamp(camDistRef.current + e.deltaY * 0.006, 4.8, 13.5);
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const inp = inputRef.current;

    // Input direction relative to camera yaw
    let moveX = (inp.right ? 1 : 0) - (inp.left ? 1 : 0) + inp.joyX;
    let moveZ = (inp.backward ? 1 : 0) - (inp.forward ? 1 : 0) + inp.joyY;
    const len = Math.hypot(moveX, moveZ);
    const isMoving = len > 0.08;
    if (len > 1) {
      moveX /= len;
      moveZ /= len;
    }

    const isRunning = isMoving && (inp.run || len > 0.85);
    const speed = isRunning ? 8.6 : 5.4;

    if (isMoving) {
      const sin = Math.sin(camYawRef.current);
      const cos = Math.cos(camYawRef.current);
      const worldDirX = moveX * cos + moveZ * sin;
      const worldDirZ = -moveX * sin + moveZ * cos;

      posRef.current.x += worldDirX * speed * dt;
      posRef.current.z += worldDirZ * speed * dt;

      const targetYaw = Math.atan2(worldDirX, worldDirZ);
      let diff = targetYaw - yawRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yawRef.current += diff * Math.min(1, dt * 12);
    }

    // Jump physics
    if (inp.jumpRequested) {
      inp.jumpRequested = false;
      if (groundedRef.current) {
        velYRef.current = 7.4;
        groundedRef.current = false;
      }
    }

    velYRef.current -= 19.5 * dt;
    posRef.current.y += velYRef.current * dt;

    // Colliders + walkable surfaces
    const resolved = resolveHorizontalCollisions(
      posRef.current.x,
      posRef.current.y,
      posRef.current.z,
      world.colliders,
      world.boundsRadius
    );
    posRef.current.x = resolved.x;
    posRef.current.z = resolved.z;

    if (posRef.current.y <= resolved.floorY) {
      posRef.current.y = resolved.floorY;
      velYRef.current = 0;
      groundedRef.current = true;
    } else {
      groundedRef.current = false;
    }

    if (interactBoostRef.current > 0) {
      interactBoostRef.current = Math.max(0, interactBoostRef.current - dt);
    }

    // Determine exact animation state
    let nextAnim: VibeyAnimState = 'idle';
    if (interactBoostRef.current > 0) {
      nextAnim = 'interact';
    } else if (!groundedRef.current) {
      nextAnim = 'jump';
    } else if (isMoving) {
      nextAnim = isRunning ? 'run' : 'walk';
    } else if (inp.gestureAnim === 'wave') {
      nextAnim = 'wave';
    } else if (inp.gestureAnim === 'sit') {
      nextAnim = 'sit';
    }
    animStateRef.current = nextAnim;

    if (playerGroupRef.current) {
      playerGroupRef.current.position.copy(posRef.current);
      playerGroupRef.current.rotation.y = yawRef.current;
    }

    // Smooth third-person camera follow
    const camDist = camDistRef.current;
    const horizDist = Math.cos(camPitchRef.current) * camDist;
    const vertDist = Math.sin(camPitchRef.current) * camDist + 1.35;
    const desiredCamX = posRef.current.x + Math.sin(camYawRef.current) * horizDist;
    const desiredCamZ = posRef.current.z + Math.cos(camYawRef.current) * horizDist;
    const desiredCamY = Math.max(1.1, posRef.current.y + vertDist);

    camera.position.lerp(new THREE.Vector3(desiredCamX, desiredCamY, desiredCamZ), Math.min(1, dt * 8));
    camTargetRef.current.set(posRef.current.x, posRef.current.y + 1.15, posRef.current.z);
    camera.lookAt(camTargetRef.current);

    // Proximity checks for interactive missions & portals
    let closestM: string | null = null;
    let closestMDist = 3.25;
    for (const m of missions) {
      const d = Math.hypot(
        posRef.current.x - m.position[0],
        posRef.current.z - m.position[2]
      );
      if (d < closestMDist) {
        closestMDist = d;
        closestM = m.id;
      }
    }

    let closestP: string | null = null;
    let closestPDist = 3.4;
    for (const p of portals) {
      const d = Math.hypot(posRef.current.x - p.x, posRef.current.z - p.z);
      if (d < closestPDist) {
        closestPDist = d;
        closestP = p.id;
      }
    }

    if (closestM !== lastNearRef.current.m || closestP !== lastNearRef.current.p) {
      lastNearRef.current = { m: closestM, p: closestP };
      onNearChange(closestM, closestP);
    }
  });

  return (
    <group ref={playerGroupRef} position={world.spawn}>
      <VibeyMaster3D
        animState={animStateRef.current}
        antennaBoost={interactBoostRef.current > 0 ? 1 : 0}
        castShadow={quality !== 'low'}
      />
      <pointLight position={[0, 1.9, 0.3]} color="#ffe27a" intensity={0.9} distance={5} />
    </group>
  );
}

export function UniverseWorldScene({
  worldId,
  unlockedWorlds,
  completedMissions,
  quality,
  isMl,
  inputRef,
  nearMissionId,
  nearPortalId,
  onNearChange,
  onSelectMission,
  onEnterPortal,
  interactTick,
}: UniverseWorldSceneProps) {
  const world = UNIVERSE_WORLDS[worldId];
  const worldMissions = useMemo(
    () => WORLD_MISSIONS.filter((m) => m.worldId === worldId),
    [worldId]
  );
  const completedSet = useMemo(() => new Set(completedMissions), [completedMissions]);
  const unlockedSet = useMemo(() => new Set(unlockedWorlds), [unlockedWorlds]);

  const dpr: [number, number] =
    quality === 'high' ? [1, 2] : quality === 'medium' ? [1, 1.5] : [0.8, 1];

  return (
    <Canvas
      shadows={quality !== 'low'}
      dpr={dpr}
      gl={{
        antialias: quality !== 'low',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      camera={{ position: [0, 5, 22], fov: 54, near: 0.2, far: 200 }}
      className="w-full h-full touch-none select-none"
    >
      <fog
        attach="fog"
        args={[world.atmosphere.fogColor, world.atmosphere.fogNear, world.atmosphere.fogFar]}
      />

      {/* Procedural Zero-Network IBL Environment Reflections for PBR Realism */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={world.atmosphere.isNight ? 1.4 : 2.2}
          color={world.atmosphere.sunColor}
          position={[12, 16, 12]}
          scale={[16, 8, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.1}
          color={world.atmosphere.accentColor}
          position={[-10, 10, -10]}
          scale={[10, 10, 1]}
          target={[0, 0, 0]}
        />
      </Environment>

      <ambientLight
        color={world.atmosphere.ambientColor}
        intensity={world.atmosphere.ambientIntensity}
      />
      <hemisphereLight
        args={[world.atmosphere.skyTop, world.atmosphere.groundColor, 0.65]}
      />
      <directionalLight
        position={[18, 28, 16]}
        color={world.atmosphere.sunColor}
        intensity={world.atmosphere.sunIntensity}
        castShadow={quality !== 'low'}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-mapSize-width={quality === 'high' ? 2048 : 1024}
        shadow-mapSize-height={quality === 'high' ? 2048 : 1024}
        shadow-camera-near={2}
        shadow-camera-far={85}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
      />

      <WorldSkyDome
        topColor={world.atmosphere.skyTop}
        bottomColor={world.atmosphere.skyBottom}
        isNight={world.atmosphere.isNight}
        particleColor={world.atmosphere.accentColor}
        highQuality={quality === 'high'}
      />

      {/* Lazy-load only the active 3D world */}
      <Suspense fallback={null}>
        {worldId === 'digital' && <LazyDigitalDimension />}
        {worldId === 'humanity' && <LazyHumanityWorld />}
        {worldId === 'lifestyle' && <LazyLifestyleGalaxy />}
        {worldId === 'knowledge' && <LazyKnowledgeKingdom />}
        {worldId === 'relationship' && <LazyRelationshipRealm />}
      </Suspense>

      {/* Playable In-World Missions */}
      {worldMissions.map((mission) => (
        <InteractiveMissionObject
          key={mission.id}
          mission={mission}
          isNear={nearMissionId === mission.id}
          isCompleted={completedSet.has(mission.id)}
          isMl={isMl}
          onSelect={onSelectMission}
        />
      ))}

      {/* Interworld Portals */}
      {world.portals.map((portal) => (
        <PortalGate
          key={portal.id}
          portal={portal}
          isNear={nearPortalId === portal.id}
          isUnlocked={unlockedSet.has(portal.targetWorld)}
          isMl={isMl}
          onEnter={onEnterPortal}
        />
      ))}

      <PlayerRig
        worldId={worldId}
        inputRef={inputRef}
        missions={worldMissions}
        portals={world.portals}
        quality={quality}
        onNearChange={onNearChange}
        interactTick={interactTick}
        onSelectMission={onSelectMission}
        onEnterPortal={onEnterPortal}
      />
    </Canvas>
  );
}
