# WebGL Explainer Recipe

Use for ordered "how X works" stories. Copy `src/widgets/ExplainerDemo.vue` (monolith → microservices) or `src/widgets/HandshakeDemo.vue` (TCP handshake) and replace the scene.

## Structure

```vue
<template>
  <div class="hw-scope @container p-4 pb-3">
    <StepStage :steps="steps" aspect="680 / 210" :aria-label="labels.join('. ')" @change="onStep">
      <div class="relative h-full w-full">
        <ThreeScene
          bare
          height="100%"
          :lights="false"
          :camera-position="[0.05, 1.3, 5.55]"
          :fov="32"
          controls="orbit"
          :rotate-limit="0.42"
          :pitch-limit="0.22"
          :zoom-min="4.5"
          :zoom-max="7.4"
          @ready="onReady"
        />
        <div class="pointer-events-none absolute bottom-2.5 right-3 hidden text-[10px] text-muted-foreground @min-[520px]:block">
          Drag to rotate · Scroll to zoom
        </div>
      </div>
    </StepStage>
  </div>
</template>
```

- `steps`: 2–4 entries with `label`, `caption`, `duration` (ms). Keep captions to one short sentence in English.
- `aspect="680 / 210"` gives ~287 px stage at 928 px chat width and ~373 px total height (scrollbar-free target in Hermes). Mobile container query drops to ~220 px stage, ~344 px total.
- `currentStep` ref is updated in `@change`; the scene callback reads it to drive damping, packet travel and reveal phases. Reset a local `stepElapsed` when the step index changes.

## Scene checklist

1. **Take over lighting** — `:lights="false"` on `ThreeScene`, then add a hemisphere light plus a near-frontal key light and a fill from the opposite side. Symmetric lighting prevents one card looking faded when slabs are rotated.
2. **Build in `onReady`** — stop any previous frame loop, dispose old textures, create groups/meshes, then register `ready.onFrame(({ dt, elapsed }) => { ... })`.
3. **Responsive root scale** — compute from the initial camera radius and FOV so the scene fills the short stage at desktop and still fits 360 px:

   ```ts
   const initialRadius = camera.position.length() || 5.7
   const halfFov = THREE.MathUtils.degToRad(camera.fov / 2)
   // inside onFrame:
   const visibleWidth = 2 * initialRadius * Math.tan(halfFov) * (camera.aspect || 2.4)
   root.scale.setScalar(THREE.MathUtils.clamp(visibleWidth / 6.4, 0.72, 1.25))
   ```

4. **Canvas textures** — draw faces, packets and badges with `document.createElement('canvas')` + `CanvasRenderingContext2D`; use `resolveColor(host, '--h-fg', ...)` helpers so light/dark frame themes inherit. Set `texture.colorSpace = THREE.SRGBColorSpace`, `anisotropy = 8`, `needsUpdate = true`. Dispose every texture on unmount/ready. Make canvas wide enough for bold text (512×128 for a 30 px badge line) or text clips.
5. **Billboards** — copy the camera quaternion onto packet/badge meshes each frame: `mesh.quaternion.copy(camera.quaternion)`; keep them as children of a root with identity rotation (scale only).
6. **Keep objects clear** — never let animated packet cards overlap solid slabs; sample only the gap segment of the rail (e.g. `curve.getPointAt(0.24 + eased * 0.52)`). Use `smoothstep` easing for travel, fade in at start and fade out after arrival. Arrows on curved rails need `quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent.normalize())`.
7. **Step state transitions** — damp amplitudes with `x += (target - x) * (1 - Math.exp(-dt * rate))`, lerp colors from a base `THREE.Color` to green/gray/positive accent, and pulse torus rings with `(elapsed * speed % 1)` for opacity/scale. Avoid allocating `new THREE.Color()` per frame; keep `railBase`, `accentColor`, `greenColor` constants.
8. **Hover hint** — bottom-right borderless text `Drag to rotate · Scroll to zoom`, hidden below ~520 px.
9. **Limited orbit only** — `rotate-limit`, `pitch-limit`, `zoom-min`, `zoom-max` belong only in explainer demos. `ThreePlayground`/`EmbedDemos` stay free OrbitControls.

## Damping phases that work well

- **Reveal:** start at step 0; for steps ≥ 1 lerp unrelated elements out and new services/cards in (`mono` vs `svc` groups).
- **Packets:** travel in first ~1.55 s of a step; fade out over 0.3 s on arrival. Trigger receiver ring pulse on arrival and fade it after ~1 s.
- **Final state:** connection/flow turns accent green or stays accent, persistent gentle rings, badge or summary appears with scale `0.88 → 1`.

## Timeline and testing

- Pause first: `document.querySelector('.sv-btn[aria-label=Pause]')?.click()`.
- Step controls: `.sv-btn[aria-label="Next step"]`, `aria-label="Previous step"`. Scrubber is `.sv-timeline`; simulated drags need `el.setPointerCapture = () => {}` and an await (Vue updates on next tick). After a simulated pointer drag the thumb and fill must report the same percentage.
- In the agent browser rAF is heavily throttled, so animated final states can take 10+ seconds or never show in a short wait. Either wait several seconds or inject a fast clock before load via `Page.addScriptToEvaluateOnNewDocument`:
  `(()=>{let t=1000; performance.now=()=>{t+=100; return t}; window.requestAnimationFrame=(cb)=>setTimeout(()=>cb(performance.now()),4);})()`
- Measure `document.body.scrollHeight` at 960 and 360 px width (set device metrics before navigation); assert no horizontal overflow and height ≤ ~380 px at desktop chat width.
- `vision_analyze` every settled step screenshot: check legibility, overlap, clipped text, contrast and direction arrows.
- Re-run `pnpm typecheck` once if it dies with exit 139 (SIGSEGV); update `registry.ts`; export with `pnpm export <PascalName>` and copy the HTML to `~/.hermes/widgets/`.
