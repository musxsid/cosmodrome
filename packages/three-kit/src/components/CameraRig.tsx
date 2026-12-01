import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { type ComponentRef, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

export interface CameraRigProps {
  readonly focusPoint: readonly [number, number, number];
  readonly isOverworldOverview: boolean;
  readonly isStoryMode: boolean;
  readonly controlsLocked?: boolean;
}

/**
 * Smoothly glides between the wide sunlit archipelago overview and cozy close-ups
 * on individual story islands while keeping damped 360-degree mouse orbit silky.
 */
export function CameraRig({
  focusPoint,
  isOverworldOverview,
  isStoryMode,
  controlsLocked = false,
}: CameraRigProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();
  const isTransitioning = useRef(true);

  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const desiredCamPos = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const [fx, fy, fz] = focusPoint;
    if (isStoryMode) {
      // Intimate 3/4 storytelling diorama framing showcasing island + boardwalk/trees
      desiredTarget.set(0, 1.75, 0);
      desiredCamPos.set(3.4, 6.2, 16.2);
    } else if (isOverworldOverview) {
      // Vast open-sea framing showing Sunlit Harbor + distant islands
      desiredTarget.set(fx, fy + 1.2, fz);
      desiredCamPos.set(fx + 5.5, fy + 11.5, fz + 27.5);
    } else {
      desiredTarget.set(fx, fy + 1.35, fz);
      desiredCamPos.set(fx + 3.2, fy + 5.2, fz + 13.5);
    }
    isTransitioning.current = true;
  }, [focusPoint, isOverworldOverview, isStoryMode, desiredTarget, desiredCamPos]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const dt = Math.min(delta, 0.05);
    const alpha = 1 - Math.exp(-3.2 * dt);

    controls.target.lerp(desiredTarget, alpha);

    if (isTransitioning.current) {
      camera.position.lerp(desiredCamPos, alpha);
      if (camera.position.distanceTo(desiredCamPos) < 0.16) {
        isTransitioning.current = false;
      }
    }

    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={!controlsLocked}
      enableDamping
      dampingFactor={0.05}
      enablePan={false}
      minDistance={6.5}
      maxDistance={52}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI * 0.455}
      rotateSpeed={0.62}
      zoomSpeed={0.82}
      onStart={() => {
        isTransitioning.current = false;
      }}
    />
  );
}
