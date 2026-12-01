# `@cosmodrome/three-kit`

Reusable 60–120 FPS WebGL / React Three Fiber building blocks shared across all Cosmodrome islands:

- **GLSL Atmospheric Sky Dome Shader:** Mood-reactive sky gradients (`dawn`, `twilight`, `midnight`, `blueprint`) + procedural starfield.
- **GLSL Iridescent Sea Shader:** Animated vertex wave displacement + Fresnel glow + audio-reactive energy pulses.
- **Instanced Shard Field:** 320 orbiting crystals drawn in **1 single GPU draw call** (`InstancedMesh`) with zero per-frame garbage collection.
- **Damped Camera Flight Rig:** Smooth frame-rate-independent camera choreography + pointer parallax.
- **Adaptive Quality Monitor:** Rolling FPS telemetry watcher for `ultra` / `balanced` / `lite` scaling.
