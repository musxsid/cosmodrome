import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";

export interface ModelAssetProps {
  readonly url: string;
  readonly position?: readonly [number, number, number];
  readonly rotation?: readonly [number, number, number];
  readonly scale?: number | readonly [number, number, number];
  readonly onClick?: () => void;
  readonly onHoverChange?: (hovered: boolean) => void;
}

/**
 * Loads and clones a curated CC0 .glb model cleanly so the same asset can be
 * instantiated across multiple islands with independent transforms and click handlers.
 */
export function ModelAsset({
  url,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  onClick,
  onHoverChange,
}: ModelAssetProps) {
  const { scene } = useGLTF(url);

  const cloned = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);

  const scaleArr: [number, number, number] =
    typeof scale === "number" ? [scale, scale, scale] : [scale[0], scale[1], scale[2]];

  return (
    <primitive
      object={cloned}
      position={[position[0], position[1], position[2]]}
      rotation={[rotation[0], rotation[1], rotation[2]]}
      scale={scaleArr}
      onClick={
        onClick
          ? (e: { stopPropagation: () => void }) => {
              e.stopPropagation();
              onClick();
            }
          : undefined
      }
      onPointerOver={
        onClick || onHoverChange
          ? (e: { stopPropagation: () => void }) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
              onHoverChange?.(true);
            }
          : undefined
      }
      onPointerOut={
        onClick || onHoverChange
          ? () => {
              document.body.style.cursor = "auto";
              onHoverChange?.(false);
            }
          : undefined
      }
    />
  );
}
