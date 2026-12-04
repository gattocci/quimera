# Rescued hair-fork kit (`archive/rescued-hair/`)

Research scope (NOT all GitHub): **CHIMERA only** — `jamesondh/chimera-vocal-synth`, `gattocci/chimera-vocal-synth-esp`, upstream branches, `refs/pull/*/head` + `refs/pull/*/merge`, tags, and forks of `jamesondh/chimera-vocal-synth`. Full findings: `docs/rescued-hair/FINDINGS.md`. Machine-readable: `CANDIDATES.md`, `ATTRIBUTION-LICENSES.md`, `ADAPTATION.md`.

## What's rescued

**Source-only snapshots** for **all six hair-bearing candidates** (no `.git`, no assets, no reference art, no `chimera/` contents, no binaries, no `*.mxl`/audio/images). Each under `<candidate>/original/`, with `RESCUED.md` (SHA + branch + source remote). Nothing is built; `archive/` is not compiled. Nothing inside `chimera/` was modified.

| # | Candidate | Branch | What's rescued | Hair | New head style (fork-local) |
|---|-----------|--------|----------------|------|------------------------------|
| 1 | `sunanooshiro__chimera-vocal-synth-fun` (`SunaNoOshiro/chimera-vocal-synth-fun`) | `docs/song-from-video-workflow` | `src`, `docs`, `package.json`, `README`, license | `renderHairLock` + sculpted hair `kuzma`/`kurgan`/`zhenya`/`katya`/`amil`/`ramil` | `HeadStyle`, `SingerStyle` `kuzma…ramil`; `style`/`voice.style`; `AnatomyView3D style?: "hairstyle or custom appearance"`; **tsc ✓**; not `HEAD_LOOKS` |
| 2 | `verusferro__chimera-vocal-synth` (`verusferro/chimera-vocal-synth`) | `covers` | `src`, `docs`, `covers` (art stripped), `package.json`, `README`, license | `niko` `N_STRANDS=36` hair/fringe/tufts/clips + `niko` hat/scarf | `niko`, `v1`, `Look`, `Costume`, `COSTUMES`, `costume`, `docs/wireframe-heads.md`; `niko` hair; `v1` no hair; **tsc ✓**; not `HEAD_LOOKS` |
| 3 | `virtualkevin__chimera-vocal-synth` (`virtualkevin/chimera-vocal-synth`) | `codex/miku-voice` | `src`, `docs`, `package.json`, `README`, license | `miku` `if(miku)` scalp meridians + pointed bangs + `CatmullRomCurve3` twin tails + pink clips + headset | `miku`, `MIKU_BODY`, `MIKU_WIDTH`, `miku-voice`, `MIKU`; not `HEAD_LOOKS`; not tsc-verified |
| 4 | `wzehan__wangchunfeng-chimera` (`WZehan/wangchunfeng-chimera`) | `main` | `src`, `docs`, `package.json`, `README`, license | `HeadwearKind` hair (`lead-bangs`,`long-hair-scarf`,`short-hair`) + `sideStrand`; `HeadwearOverlay.tsx`; `headwearForVoice`; `DuetPage→AnatomyView3D→anatomy3d` | hair via `headwear`, not scalp; **no new head style**; not `HEAD_LOOKS`; not tsc-verified |
| 5 | `cyphernaught-0x__chimera-vocal-synth` (`CypherNaught-0x/chimera-vocal-synth`) | `self-oscillating-folds` | `src`, `docs`, `package.json`, `README`, license | `BROW_HAIRS=64`,`BROW_JIT`, animated eyebrow hairs on `beams.seg` (`LineSegments2`) | **eyebrow hairs only; no new head style**; not `HEAD_LOOKS`; not tsc-verified |
| 6 | `sohlis__chimera-vocal-synth` (`sohlis/chimera-vocal-synth`) | `main` | `src`, `fan-videos` (art stripped), `package.json`, `README`, license | separate PIL `fan-videos/build_videos.py` cartoon hair (`hair strand 1/2`,`hair swoop`,`side hair`); **not CHIMERA head** | **no CHIMERA head change; no new head style**; not CHIMERA hair |

## Also adapted (on hand)

- **`src/layers/hairSunaNoOshiro.ts`** (Quimera source, NOT inside `chimera/`): faithful adaptation of `SunaNoOshiro` `renderHairLock`. Original Catmull-Rom + Frenet–Darboux + `freq/amp/phase/samplesPerSeg` + harmonic `c1/s1` + taper `0.70+0.40 sin(u^0.85π)` + `amp*taper` + `k` scale; output `L.p + L.end`. Adapted: no `Lines`, no `L.end`, no `k` closure, `scale`; `renderHairLock(controlPts, options): Vec3[]`, `renderHairLockFlat(...): number[]`; `[]` if `n<2`/`total<2`. **Not wired into `RigScene`; hair remains archived & not selectable; no CHIMERA edit.** Smoke: 113 finite points, `bun run typecheck` ✓. See `ADAPTATION.md`.
- Original verbatim `renderHairLock` remains in `sunanooshiro__chimera-vocal-synth-fun/original/src/ui/render/anatomy3d.ts` (~lines 1150-1218).

## What was NOT rescued / what this kit is NOT

- **No upstream hair.** `jamesondh` upstream + `gattocci-esp` + `jamesondh` PRs/branches have none; `HEAD_LOOKS={classic,skinned,vocal,outside}` intact.
- **No hair mesh, no hair card, no `THREE.LineSegments` hair, no hair shader, no `groom`, no `follicle`, no `shell hair`, no `fur mesh`, no `pelo sintético`.** All wireframe-line.
- **No assets/reference art.** `niko`/`v1` reference Blender meshes not shipped; `niko` OneShot free-use + optional credit `@pungsun3497`; `v1` **CC BY-NC-ND 4.0, don't redistribute**; PIL fan-video art removed. No `chimera/`.
- **Hair-named noise not rescued** (`HAIRLINE`,`SCALP_*`,`BROW_HAIRS` counts aside, `beaded strands` nerves, `fosterBrownHair.mxl`, `Badestrand`, `wig`=wiggle, `pelo` Portuguese, `chair`,`fair`,`crosshair`,Hershey `hairline`,`flatulence`,`fur`/`whiskers`,`wig`,`mechan*`,Alice, etc.).
- **Not a full port.** These forks are **pre-`src/rig`** (based on `e939cf73…`), not upstream `wearHead`, not `HEAD_LOOKS`-integrated, **not browser-tested**; only SunaNoOshiro + verusferro `bunx tsc --noEmit` exit 0; no `bun run build`/WASM/browser on forks; hair not visually verified. Re-enabling hair in Quimera or integrating new heads = **separate conscious work**; **cannot edit `chimera/`.** Our own archived hair (`docs/archive/hair.md`, `archive/layers/`) remains.
