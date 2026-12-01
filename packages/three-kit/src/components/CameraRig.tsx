import { useFrame, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";

export interface CameraRigProps {
  readonly focusPoint: readonly [number, number, number];
  readonly isZoomedIn: boolean;
}

/**
 * Smooth frame-rate-independent damped camera controller with subtle pointer parallax.
 */
export function CameraRig({ focusPoint, isZoomedIn }: CameraRigProps) {
  const { camera, pointer } = useThree();
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLook = useMemo(() => new THREE.Vector3(), []);
  const currentLook = useMemo(() => new THREE.Vector3(0, 0.5, 0), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const alpha = 1 - Math.exp(-3.4 * dt);

    const [fx, fy, fz] = focusPoint;
    if (isZoomedIn) {
      desiredPos.set(fx + pointer.x * 1.1, fy + 3.2 + pointer.y * 0.7, fz + 7.2);
    } else {
      desiredPos.set(fx + pointer.x * 2.2, fy + 8.5 + pointer.y * 1.1, fz + 18.5);
    }

    desiredLook.set(fx, fy + 0.6, fz);

    camera.position.lerp(desiredPos, alpha);
    currentLook.lerp(desiredLook, alpha);
    camera.lookAt(currentLook);
  });

  return null;
}
