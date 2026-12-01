import type { QualityTier } from "@cosmodrome/contracts";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

export interface AdaptiveQualityMonitorProps {
  readonly tier: QualityTier;
  readonly onFpsSample?: (fps: number) => void;
}

/**
 * Measures rolling browser frame times inside the render loop without triggering
 * per-frame React renders—reporting averaged FPS once every second.
 */
export function AdaptiveQualityMonitor({ onFpsSample }: AdaptiveQualityMonitorProps) {
  const frames = useRef(0);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    frames.current += 1;
    elapsed.current += delta;

    if (elapsed.current >= 1.0) {
      const fps = Math.round(frames.current / elapsed.current);
      onFpsSample?.(fps);
      frames.current = 0;
      elapsed.current = 0;
    }
  });

  return null;
}

export function getDprForTier(tier: QualityTier): [number, number] {
  switch (tier) {
    case "lite":
      return [0.75, 1.0];
    case "balanced":
      return [1.0, 1.5];
    case "ultra":
    default:
      return [1.0, 2.0];
  }
}
