# Integrated hair (SunaNoOshiro `kuzma…ramil`, adapted, OPTIONAL)

**Decision:** integrate **SunaNoOshiro** hair, Quimera-side only. **`chimera/` is never edited.** `bodyStyle`, `layers.*`, ropa and **our original poor hair** remain archived; **hair is NOT mandatory.** No `HEAD_LOOKS` change; hair is an overlay, not a new `HeadLook`. No `layers.hair` schema re-enable; **`Character.hair`** is a simple optional field (not `layers`).

## NOT mandatory + UI + types

- **Not mandatory:** `Character.hair?` optional; **default `"none"`**; `none` = no hair. `validateScene` accepts optional `hair`, rejects unknown. `RigScene` `style: ch.hair ?? "none"`; `sceneStructureKey` includes `hair`. 
- **Interface:** `src/SceneApp.tsx`, per-character card **Pelo** `<select>`, value `ch.hair ?? "none"`, `updateCharacter(ch.id,{hair:...})`. Options from `HAIR_STYLES`; `none`="ninguno". 
- **`HairStyle`** (`src/scene.ts`, `HAIR_STYLES`): `"none" | "kuzma" | "kurgan" | "zhenya" | "katya" | "amil" | "ramil"`. **Different types.** 

**SunaNoOshiro `kuzma`** rescued + `renderHairLock`. `kurgan`/`zhenya` alias. `amil`/`ramil` shared short-fade. **`kuzma` reproduced faithfully; `kurgan`/`zhenya` + `katya` + `amil`/`ramil` are adapted, not pixel-exact source ports.** (`katya` `kurgan` `zhenya` `amil` `ramil` original `SunaNoOshiro` rescued source under `archive/rescued-hair/...`; exact source can be consulted.) 

## Types rendered

- **`kuzma`** `#6ad8ff`, `opacity .92`, `samplesPerSeg 16`, `group` `"quimera-hair-sunanooshiro-kuzma"`→`...-${style}`. `renderHairLock`. `templeTendril` left; crown 3/side; mid 4/side; rear 3/side. Catmull-Rom; Frenet–Darboux; `c1=cos(th)+.18cos(2th)`,`s1=sin(th)+.18sin(2th)`; `freq/amp/phase`; `taper=.70+.40 sin(u^.85π)`; `amp*taper`; `k`. **21 locks; 1909 finite pts (scale1).** Forehead/temples open. 
- **`kurgan` / `zhenya`** `#f39c12`; receding `zalisina`; sideburn; ear→nape; midline crown→nape; combed-back; chignon concentric + spiral; light `renderHairLock`. `kurgan`→`zhenya`. **13 locks.**
- **`katya`** `#a29bfe`; center-part; `frontLock`; `sweep1-4`; `katya` bun `bx=-5.6,by=11.4`; concentric `[1.45,1.10,.78,.45]`; `rBun*1.15`; spiral `[.2,-.2]`,`u*π*3.5`,`.28+1.15u`,`1.15`. (In-ear/winged/red-lip NOT ported.) **17 locks.**
- **`amil` / `ramil`** dark `#2b1b12`; short fade; crisp hairline; side tuck; short spikes; `ramil` slight extra. **11/12.** (Hairline + `if(amil/ramil)`.) 
- **`none`** no `THREE.Line`; empty group; no hair. 

**Rendering** `THREE.Line` (no `THREE.LineSegments`, no mesh/card, no hair shader, no `groom`, no `follicle`, no amplitude/viseme); `THREE.Group`, `LineBasicMaterial` `transparent`, `depthTest=true`, `depthWrite=false`, `AdditiveBlending`, `renderOrder=2`, `frustumCulled=false`, `opacity`. `scale=model.tract.scale`. Inside CHIMERA `RigHead.head.headGroup`. **skull-fixed, not jaw; not articulator; lip-sync unaffected; intended NOT to cover face/boca/labios/tracto.** `dispose`, `setVisible`. 

## `kuzma` `renderHairLock` faithful part

`renderHairLock` adapted `src/layers/hairSunaNoOshiro.ts`, `scale=k`, `samplesPerSeg=16`, no `Lines`. `buildKuzmaHairLocks` `kuzma`. Original verbatim + `tsc` rescue in `archive/rescued-hair/...`. 

## Original poor hair vs this

`docs/archive/hair.md` + `archive/layers/hair*` = **our original poor hair**, archived; **not re-enabled.** This = **optional SunaNoOshiro hair**. `docs/archive/hair.md` "not rendered" refers to original. 

## Built / NOT seen

`bun run typecheck` ✓; `bun run build` ✓; smoke per style `none/kuzma/kurgan/zhenya/katya/amil/ramil` finite. **NOT browser-verified.** Cannot assert visible, no-flicker, no-penetration, no face/labios cover, lip-sync-in-motion, resting, `katya`/`zhenya` visual match. **No screenshot.** `bun run dev` / `bun run build && bun run preview` (audio user gesture). Preview stopped per request. **CHIMERA not edited.**
