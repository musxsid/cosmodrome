import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { type ComponentRef, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

export interface CameraRigProps {
  readonly focusPoint: readonly [number, number, number];
  readonly isZoomedIn: boolean;
}

/**
 * Smoothly glides the camera to each newly selected zone while giving the user
 * silky 360-degree damped orbit + zoom control around the active island.
 */
export function CameraRig({ focusPoint, isZoomedIn }: CameraRigProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();
  const isTransitioning = useRef(true);

  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const desiredCamPos = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const [fx, fy, fz] = focusPoint;
    desiredTarget.set(fx, fy + 1.1, fz);
    if (isZoomedIn) {
      desiredCamPos.set(fx + 2.2, fy + 3.6, fz + 8.8);
    } else {
      desiredCamPos.set(fx, fy + 7.2, fz + 18.8);
    }
    isTransitioning.current = true;
  }, [focusPoint, isZoomedIn, desiredTarget, desiredCamPos]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const dt = Math.min(delta, 0.05);
    const alpha = 1 - Math.exp(-3.4 * dt);

    controls.target.lerp(desiredTarget, alpha);

    if (isTransitioning.current) {
      camera.position.lerp(desiredCamPos, alpha);
      if (camera.position.distanceTo(desiredCamPos) < 0.14) {
        isTransitioning.current = false;
      }
    }

    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.05}
      enablePan={false}
      minDistance={5.2}
      maxDistance={30}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI * 0.46}
      rotateSpeed={0.62}
      zoomSpeed={0.78}
      onStart={() => {
        isTransitioning.current = false;
      }}
    />
  );
}
