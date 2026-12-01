"use client";

import { ISLANDS, type IslandId, type PetSpecies } from "@cosmodrome/contracts";
import { Html } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

export interface IslandPetProps {
  readonly activeIsland: IslandId;
  readonly isStoryMode: boolean;
  readonly speechBubble: string | null;
  readonly isSpeaking: boolean;
  readonly onPetTap: () => void;
  readonly onPetDragRelease: () => void;
  readonly onHoverPet?: () => void;
  readonly onDragLockChange: (locked: boolean) => void;
  readonly audioEnergyRef: React.MutableRefObject<number>;
}

/**
 * Renders a distinct 3D pet companion per island (Lantern Fox, Blossom Songbird,
 * Spark Cat, Brass Turtle, Dusk Deer-Sprite) with smooth touch/drag physics,
 * happy flip animations, sparkle heart bursts, and a floating 3D speech bubble.
 */
export function IslandPet({
  activeIsland,
  isStoryMode,
  speechBubble,
  isSpeaking,
  onPetTap,
  onPetDragRelease,
  onHoverPet,
  onDragLockChange,
  audioEnergyRef,
}: IslandPetProps) {
  const island = ISLANDS[activeIsland];
  const species: PetSpecies = island.companion.species;
  const { camera } = useThree();

  const rootRef = useRef<THREE.Group>(null);
  const bodyRigRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const tailOrWingLRef = useRef<THREE.Mesh>(null);
  const tailOrWingRRef = useRef<THREE.Mesh>(null);
  const propSpinRef = useRef<THREE.Mesh>(null);
  const burstRef = useRef<THREE.Group>(null);

  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  const dragPointerStart = useRef({ x: 0, y: 0, moved: false });
  const dragOffset = useRef(new THREE.Vector3());
  const dragVelocity = useRef(new THREE.Vector3());
  const currentPos = useRef(new THREE.Vector3(3.2, 2.7, 2.8));
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const camRight = useMemo(() => new THREE.Vector3(), []);
  const camUp = useMemo(() => new THREE.Vector3(), []);

  const flipSpin = useRef(0);
  const burstTimer = useRef(0);

  const triggerHappyFlip = () => {
    flipSpin.current = Math.PI * 2;
    burstTimer.current = 1.0;
  };

  useEffect(() => {
    if (!dragging) return;

    const handleMove = (e: PointerEvent) => {
      const dx = e.clientX - dragPointerStart.current.x;
      const dy = e.clientY - dragPointerStart.current.y;
      if (Math.hypot(dx, dy) > 6) {
        dragPointerStart.current.moved = true;
      }

      camRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
      camUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();

      const scale = 0.018;
      const nextOffset = new THREE.Vector3()
        .addScaledVector(camRight, dx * scale)
        .addScaledVector(camUp, -dy * scale);

      // Clamp drag reach cleanly so the pet stays near the island
      if (nextOffset.length() > 5.5) {
        nextOffset.setLength(5.5);
      }
      dragVelocity.current.copy(nextOffset).sub(dragOffset.current);
      dragOffset.current.copy(nextOffset);
    };

    const handleUp = () => {
      setDragging(false);
      onDragLockChange(false);
      document.body.style.cursor = "auto";

      if (dragPointerStart.current.moved) {
        triggerHappyFlip();
        onPetDragRelease();
      } else {
        triggerHappyFlip();
        onPetTap();
      }
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
  }, [dragging, camera, camRight, camUp, onDragLockChange, onPetDragRelease, onPetTap]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const energy = audioEnergyRef.current;

    const [ix, iy, iz] = isStoryMode ? [0, 0, 0] : island.orbitPosition;
    const perchX = isStoryMode ? 3.2 : 4.1;
    const perchZ = isStoryMode ? 2.5 : 3.5;

    if (!dragging) {
      // Elastic spring back to zero drag offset
      dragOffset.current.lerp(new THREE.Vector3(0, 0, 0), 1 - Math.exp(-6.5 * dt));
      dragVelocity.current.multiplyScalar(0.85);
    }

    const bounceSpeed = hovered || isSpeaking ? 3.4 : 2.1;
    const hop = Math.abs(Math.sin(t * bounceSpeed)) * (hovered ? 0.28 : 0.18);
    const swayX = Math.cos(t * 0.75) * 0.45;
    const swayZ = Math.sin(t * 0.75) * 0.35;

    targetPos
      .set(ix + perchX + swayX, iy + 2.55 + hop, iz + perchZ + swayZ)
      .add(dragOffset.current);

    currentPos.current.lerp(targetPos, 1 - Math.exp((dragging ? -18 : -4.2) * dt));

    if (rootRef.current) {
      rootRef.current.position.copy(currentPos.current);
      const tilt = THREE.MathUtils.clamp(-dragVelocity.current.x * 1.4, -0.5, 0.5);
      rootRef.current.rotation.z = THREE.MathUtils.lerp(rootRef.current.rotation.z, tilt, 0.22);
    }

    if (bodyRigRef.current) {
      // Celebratory 360-degree flip animation
      if (flipSpin.current > 0.01) {
        const step = Math.min(flipSpin.current, dt * 11.5);
        flipSpin.current -= step;
        bodyRigRef.current.rotation.y += step;
      } else {
        const idleYaw = Math.sin(t * 0.95) * (hovered ? 0.45 : 0.22);
        bodyRigRef.current.rotation.y = THREE.MathUtils.lerp(
          bodyRigRef.current.rotation.y,
          idleYaw,
          0.12,
        );
      }

      // Squash & stretch when petted, speaking, or pulled
      const stretchY = dragging ? 1.15 : isSpeaking ? 1.0 + Math.sin(t * 14) * 0.06 : 1.0;
      const squashXZ = dragging ? 0.9 : hovered ? 1.1 : 1.0 + energy * 0.1;
      bodyRigRef.current.scale.set(
        THREE.MathUtils.lerp(bodyRigRef.current.scale.x, squashXZ, 0.2),
        THREE.MathUtils.lerp(bodyRigRef.current.scale.y, stretchY * (hovered ? 1.08 : 1.0), 0.2),
        THREE.MathUtils.lerp(bodyRigRef.current.scale.z, squashXZ, 0.2),
      );
    }

    // Species-specific ear/wing/tail animations
    const animSpeed = hovered || dragging ? 12 : 4.2;
    if (tailOrWingLRef.current && tailOrWingRRef.current) {
      if (species === "songbird") {
        const flap = Math.sin(t * (animSpeed + 4)) * 0.55;
        tailOrWingLRef.current.rotation.z = flap + 0.25;
        tailOrWingRRef.current.rotation.z = -flap - 0.25;
      } else {
        const wag = Math.sin(t * animSpeed) * 0.28;
        tailOrWingLRef.current.rotation.z = wag;
        tailOrWingRRef.current.rotation.z = -wag;
      }
    }

    if (propSpinRef.current) {
      propSpinRef.current.rotation.y += dt * (hovered || dragging ? 3.5 : 1.1);
    }

    // Natural eye blink
    const blink = t % 4.1 > 3.96 ? 0.14 : 1.0;
    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.scale.y = THREE.MathUtils.lerp(leftEyeRef.current.scale.y, blink, 0.45);
      rightEyeRef.current.scale.y = THREE.MathUtils.lerp(rightEyeRef.current.scale.y, blink, 0.45);
    }

    // Animate 3D burst hearts/sparkles on click or release
    if (burstRef.current) {
      if (burstTimer.current > 0) {
        burstTimer.current = Math.max(0, burstTimer.current - dt * 1.45);
        const p = 1 - burstTimer.current;
        burstRef.current.visible = true;
        burstRef.current.children.forEach((child, idx) => {
          const a = (idx / 6) * Math.PI * 2;
          child.position.set(
            Math.cos(a) * (0.4 + p * 1.15),
            0.3 + p * 1.05,
            Math.sin(a) * (0.4 + p * 1.15),
          );
          child.scale.setScalar((1 - p) * 0.14);
        });
      } else {
        burstRef.current.visible = false;
      }
    }
  });

  const bodyColors: Record<PetSpecies, { main: string; trim: string }> = {
    fox: { main: "#fff7ed", trim: "#f59e0b" },
    songbird: { main: "#fdf2f8", trim: "#ec4899" },
    cat: { main: "#ffedd5", trim: "#f97316" },
    turtle: { main: "#dcfce7", trim: "#d97706" },
    sprite: { main: "#ecfdf5", trim: "#10b981" },
  };
  const palette = bodyColors[species];

  return (
    <group ref={rootRef}>
      <group
        ref={bodyRigRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          dragPointerStart.current = { x: e.clientX, y: e.clientY, moved: false };
          setDragging(true);
          onDragLockChange(true);
          document.body.style.cursor = "grabbing";
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          if (!dragging) document.body.style.cursor = "grab";
          setHovered(true);
          onHoverPet?.();
        }}
        onPointerOut={() => {
          if (!dragging) document.body.style.cursor = "auto";
          setHovered(false);
        }}
      >
        {/* Main Cozy Plump Body */}
        <mesh scale={species === "turtle" ? [1.1, 0.85, 1.15] : [1, 1.08, 0.96]}>
          <sphereGeometry args={[0.45, 24, 20]} />
          <meshStandardMaterial color={palette.main} roughness={0.62} />
        </mesh>

        {/* Expressive Eyes & Warm Rosy Cheeks */}
        <mesh ref={leftEyeRef} position={[-0.15, 0.07, 0.39]}>
          <sphereGeometry args={[0.052, 12, 10]} />
          <meshStandardMaterial color="#2b1e16" roughness={0.2} />
        </mesh>
        <mesh ref={rightEyeRef} position={[0.15, 0.07, 0.39]}>
          <sphereGeometry args={[0.052, 12, 10]} />
          <meshStandardMaterial color="#2b1e16" roughness={0.2} />
        </mesh>
        <mesh position={[-0.24, -0.02, 0.36]}>
          <sphereGeometry args={[0.048, 10, 8]} />
          <meshStandardMaterial color="#fda4af" roughness={0.85} />
        </mesh>
        <mesh position={[0.24, -0.02, 0.36]}>
          <sphereGeometry args={[0.048, 10, 8]} />
          <meshStandardMaterial color="#fda4af" roughness={0.85} />
        </mesh>

        {/* Species 1: Lantern Fox (Kori) — Pointed Ears, Bushy Tail & Leaf Crown */}
        {species === "fox" && (
          <group>
            <mesh position={[-0.24, 0.42, 0.05]} rotation={[0, 0, 0.25]}>
              <coneGeometry args={[0.14, 0.34, 8]} />
              <meshStandardMaterial color={palette.trim} roughness={0.6} />
            </mesh>
            <mesh position={[0.24, 0.42, 0.05]} rotation={[0, 0, -0.25]}>
              <coneGeometry args={[0.14, 0.34, 8]} />
              <meshStandardMaterial color={palette.trim} roughness={0.6} />
            </mesh>
            <mesh ref={tailOrWingLRef} position={[0, -0.15, -0.45]} rotation={[-0.5, 0, 0]} scale={[0.7, 0.7, 1.3]}>
              <sphereGeometry args={[0.24, 14, 12]} />
              <meshStandardMaterial color={palette.trim} roughness={0.65} />
            </mesh>
            <mesh ref={tailOrWingRRef} position={[0.04, 0.52, 0.08]} rotation={[0.2, 0.2, -0.4]} scale={[1.1, 0.35, 0.6]}>
              <sphereGeometry args={[0.14, 10, 8]} />
              <meshStandardMaterial color="#4ade80" roughness={0.7} />
            </mesh>
          </group>
        )}

        {/* Species 2: Blossom Songbird (Pip) — Flapping Wings, Golden Beak & Petal Crown */}
        {species === "songbird" && (
          <group>
            <mesh ref={tailOrWingLRef} position={[-0.48, 0.02, 0]} scale={[0.7, 0.35, 0.9]}>
              <sphereGeometry args={[0.28, 14, 12]} />
              <meshStandardMaterial color={palette.trim} roughness={0.6} />
            </mesh>
            <mesh ref={tailOrWingRRef} position={[0.48, 0.02, 0]} scale={[0.7, 0.35, 0.9]}>
              <sphereGeometry args={[0.28, 14, 12]} />
              <meshStandardMaterial color={palette.trim} roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.0, 0.48]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.075, 0.16, 8]} />
              <meshStandardMaterial color="#fbbf24" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.48, 0.05]}>
              <octahedronGeometry args={[0.12, 0]} />
              <meshStandardMaterial color="#f472b6" emissive="#f472b6" emissiveIntensity={0.6} />
            </mesh>
          </group>
        )}

        {/* Species 3: Boardwalk Spark Cat (Mochi) — Perky Cat Ears, Star Charm & Tail */}
        {species === "cat" && (
          <group>
            <mesh position={[-0.26, 0.38, 0.04]} rotation={[0, 0, 0.35]}>
              <coneGeometry args={[0.13, 0.26, 4]} />
              <meshStandardMaterial color={palette.trim} roughness={0.6} />
            </mesh>
            <mesh position={[0.26, 0.38, 0.04]} rotation={[0, 0, -0.35]}>
              <coneGeometry args={[0.13, 0.26, 4]} />
              <meshStandardMaterial color={palette.trim} roughness={0.6} />
            </mesh>
            <mesh ref={tailOrWingLRef} position={[0.25, -0.1, -0.45]} rotation={[0.5, 0.3, 0]}>
              <capsuleGeometry args={[0.07, 0.36, 6, 10]} />
              <meshStandardMaterial color={palette.trim} roughness={0.6} />
            </mesh>
            <mesh ref={tailOrWingRRef} position={[0, -0.26, 0.35]}>
              <octahedronGeometry args={[0.1, 0]} />
              <meshStandardMaterial color="#fde047" emissive="#fbbf24" emissiveIntensity={1.2} />
            </mesh>
          </group>
        )}

        {/* Species 4: Clockwork Brass Turtle (Bramble) — Copper Gear Shell & Goggles */}
        {species === "turtle" && (
          <group>
            <mesh position={[0, 0.12, -0.14]} scale={[1.15, 0.9, 1.1]}>
              <sphereGeometry args={[0.42, 18, 14]} />
              <meshStandardMaterial color={palette.trim} metalness={0.55} roughness={0.35} />
            </mesh>
            <mesh ref={propSpinRef} position={[0, 0.52, -0.12]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.22, 0.05, 8, 16]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.75} roughness={0.25} />
            </mesh>
            <mesh ref={tailOrWingLRef} position={[-0.15, 0.22, 0.36]}>
              <torusGeometry args={[0.09, 0.025, 8, 20]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh ref={tailOrWingRRef} position={[0.15, 0.22, 0.36]}>
              <torusGeometry args={[0.09, 0.025, 8, 20]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        )}

        {/* Species 5: Dusk Firefly Deer-Sprite (Luma) — Antlers & Firefly Glow Tail */}
        {species === "sprite" && (
          <group>
            <mesh ref={tailOrWingLRef} position={[-0.22, 0.48, 0]} rotation={[0, 0, 0.3]}>
              <cylinderGeometry args={[0.03, 0.04, 0.32, 8]} />
              <meshStandardMaterial color="#fde68a" roughness={0.5} />
            </mesh>
            <mesh ref={tailOrWingRRef} position={[0.22, 0.48, 0]} rotation={[0, 0, -0.3]}>
              <cylinderGeometry args={[0.03, 0.04, 0.32, 8]} />
              <meshStandardMaterial color="#fde68a" roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.1, -0.5]}>
              <sphereGeometry args={[0.16, 14, 12]} />
              <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={1.8} />
            </mesh>
          </group>
        )}

        {/* Warm Floating Collar Halo */}
        <mesh position={[0, -0.25, 0]} rotation={[Math.PI * 0.5, 0, 0]}>
          <torusGeometry args={[0.52, 0.035, 10, 32]} />
          <meshStandardMaterial
            color={island.companion.spiritColor}
            emissive={island.companion.spiritColor}
            emissiveIntensity={isSpeaking || hovered ? 1.6 : 0.9}
          />
        </mesh>

        <pointLight
          position={[0, -0.25, 0]}
          color={island.companion.spiritColor}
          intensity={1.6}
          distance={5.5}
        />
      </group>

      {/* Joyful 3D Sparkle Burst When Tapped or Released From Drag */}
      <group ref={burstRef} visible={false}>
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <mesh key={idx}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? "#fbbf24" : "#f472b6"}
              emissive={idx % 2 === 0 ? "#f59e0b" : "#ec4899"}
              emissiveIntensity={1.8}
            />
          </mesh>
        ))}
      </group>

      {/* Floating 3D Speech Bubble Anchored Above the Pet's Head (Never Covers Pet!) */}
      {(speechBubble || hovered) && !dragging && (
        <Html position={[0, 1.25, 0]} distanceFactor={13}>
          <article
            style={{ width: "260px", transform: "translate(-50%, -100%)" }}
            className="pointer-events-none rounded-2xl border-2 border-[#e7d5b8] bg-[#fffaf0]/95 px-4 py-2.5 text-center shadow-xl backdrop-blur-md"
          >
            <p className="text-xs font-bold leading-snug text-[#2b1e16]">
              {speechBubble ?? `${island.companion.name} — Click or drag me!`}
            </p>
          </article>
        </Html>
      )}
    </group>
  );
}
