# Integrated hair (SunaNoOshiro `kuzma`, adapted)

**Decision:** integrate **one** hair implementation, Quimera-side only. **`chimera/` is never edited.** `bodyStyle`, `layers.*`, ropa and **our original poor hair** remain archived; **hair now renders by default.** This does not change CHIMERA `HEAD_LOOKS`; it's an overlay, not a new `HeadLook`.

## What

- **Candidate:** `SunaNoOshiro/chimera-vocal-synth-fun@docs/song-from-video-workflow`, style `kuzma`, **rescued** `archive/rescued-hair/sunanooshiro__chimera-vocal-synth-fun/original/`. 
- **Adapted helper:** `src/layers/hairSunaNoOshiro.ts` (`renderHairLock`, `renderHairLockFlat`; Catmull-Rom + Frenet–Darboux; `freq/amp/phase/samplesPerSeg`; `c1/s1`; `taper`; `scale=k`; `Vec3[]`; no `Lines`; no audio/lip-sync).
- **Layer:** `src/layers/hairSunaNoOshiroLayer.ts` (`createKuzmaHair`, `buildKuzmaHairLocks`, `KUZMA_HAIR_COLOR="#6ad8ff"`, `opacity .92`, `samplesPerSeg 16`).
- **Render:** `THREE.Line` (original `Lines`→line; **no `THREE.LineSegments`, no hair mesh/card, no hair shader, no `groom`, no `follicle`**); `THREE.Group` `"quimera-hair-sunanooshiro-kuzma"`, locks `kuzma-hair-lock-N`. `scale=model.tract.scale`. 
- **Placement:** added inside CHIMERA `RigHead.head.headGroup` (`Anatomy3D.headGroup` == `beams.group`, **skull-fixed**, `drawing.mounted=true`, head-pose applied; same skull group CHIMERA draws into; `wearHead` `mount` applies; **not jaw**; not articulator/viseme; not amplitude). Quimera **`RigScene.tsx`** calls `createKuzmaHair(head.head.headGroup, model, {color:"#6ad8ff", opacity:0.92})`. 
- **`kuzma` geometry reproduced:** `templeTendril` left; `freq/amp/phase` `2.2/.45/.4`, crown `2.8+/3.5+`,`2.8+.3+/+ .08`,`1.3+(.3/1.8)`, mid `2.9+/3.5+`,`2.9+.3+/+.08`,`1.4+(.2/1.9)`, rear `2.7+/3.5+`,`2.7+.3+/+.08`,`1.5+(.4/2.0)`; `samplesPerSeg=16`; `startS`, Catmull-Rom `p0/p3`, `k`, `c1=cos(th)+0.18cos(2th)`, `s1=sin(th)+0.18sin(2th)`, `taper=0.70+0.40 sin(u^.85π)`, `amp*taper`. **`kuzma` `#6ad8ff`.** Original `group(fixed,...1.35,0.92)`. 
- **Counts:** 21 locks (1+3*2+4*2+3*2); smoke 1909 finite pts (scale1); `n<2→[]`. 
- **Material:** `LineBasicMaterial` `transparent`, `depthTest=true`, `depthWrite=false`, `AdditiveBlending`, `frustumCulled=false`, `renderOrder=2`, `depthTest`. **Forehead/temples open (`kuzma`); intended NOT to cover face/boca/labios/tracto; lip-sync unaffected.** `dispose()` removes + disposes geometry/material; `setVisible`. 

## Hair archived vs integrated

- **`docs/archive/hair.md` + `archive/layers/hair*`:** our **original poor hair** (guides+daughters, failed, not re-enabled, `src` removed). **`docs/archive/hair.md` says "not rendered" for THAT archived layer; superseded for rendering by THIS integration.** Hair feature no longer "nothing rendered": **SunaNoOshiro `kuzma` rendered.** Original poor hair NOT resurrected. 
- **No `layers.hair` schema re-enable; no per-character panel; default-on.** Not choosing `HEAD_LOOKS`. 
- **CHIMERA untouched; no `chimera/` edit.** 

## Built / seen

`bun run typecheck` ✓; `bun run build` ✓ (`wasm`+`tsc`+`vite`, benign `INEFFECTIVE_DYNAMIC_IMPORT`); `buildKuzmaHairLocks` smoke. **NOT browser-verified.** **We cannot assert on-screen visibility, no-face-cover, no-flicker, no-penetration, lip-sync-in-motion, resting transition, audio, or user sees it without a browser.** To see: `bun run dev` (starts WASM + Vite `127.0.0.1`, audio from user gesture) or `bun run build && bun run preview`. **NOT claiming rendered screenshot.** (No browser tool in this environment.)
