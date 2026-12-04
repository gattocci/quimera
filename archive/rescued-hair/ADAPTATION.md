# Adaptation notes

## Primary adaptation implemented

**Source:** `SunaNoOshiro/chimera-vocal-synth-fun` @ `docs/song-from-video-workflow`, `src/ui/render/anatomy3d.ts` `renderHairLock` (lines ~1150-1218; rescued verbatim under `sunanooshiro__chimera-vocal-synth-fun/original/`).
**Target:** `src/layers/hairSunaNoOshiro.ts` (Quimera, **NOT inside `chimera/`**). Faithful port.

### Original (verbatim semantics)
```
const renderHairLock = (L, controlPts, {freq, amp, phase, samplesPerSeg}) => {
  samples = samplesPerSeg ?? 18; n = controlPts.length; if (n<2) return;
  // Catmull-Rom spine: p0=clamp(i-1,0), p1=i, p2=i+1, p3=clamp(i+2,n-1); startS=i===0?0:1; s<=samples; t=s/samples; t2,t3
  //   0.5*((2*p1)+(-p0+p2)t + (2*p0-5*p1+4*p2-p3)t2 + (-p0+3*p1-3*p2+p3)t3) per axis
  // total=spine.length; if(total<2) return;
  // per j: u=j/(total-1); pPrev=clamp(j-1,0); pNext=clamp(j+1,total-1); tangent normalized;
  // up=(|ty|>0.9 ? (1,0,0):(0,1,0)); normal=(up × tangent) normalized; binormal=(tangent × normal);
  // th=u*freq*2π+phase; c1=cos(th)+0.18cos(2th); s1=sin(th)+0.18sin(2th);
  // taper=0.70+0.40*sin(u^0.85*π); amp=amp*taper;
  // disp=amp*(c1*n + s1*b); L.p((p+disp)*k,...);  // k = CHIMERA body scale
  // L.end();
}
```

### Adapted
- `renderHairLock(controlPts, {freq, amp, phase, samplesPerSeg?, scale?}): Vec3[]`
- `renderHairLockFlat(...): number[]`
- **no `Lines`, no `L.p`, no `L.end`, no `group`, no `k` closure**; `scale ?? 1`; original `k`→`scale`; `(p+disp)*scale`.
- `controlPts` unchanged; output finite `Vec3[]`; `n<2 || total<2 -> []`.
- `Vec3=[number,number,number]`. Pure; **no THREE, no CHIMERA, no audio, no lip-sync, no style/HeadStyle/HEAD_LOOKS.**
- `freq`/`amp`/`phase`/`samplesPerSeg` semantics preserved; `samplesPerSeg ?? 18`; `c1/s1`, `taper`, `amp*taper`, `startS`, clamping preserved.

### Caller responsibility (not done here)
Build rendering with `THREE.Line`/`THREE.LineLoop`/`THREE.LineSegments`/CHIMERA `Lines`/`Beams`; `scale=model.tract.scale`; skull-fixed (not jaw); **must not cover face/boca/labios/tracto**; **not rendered now; hair remains archived & not selectable**. `bun run typecheck` ✓; smoke 113 finite pts. **Not browser-tested.**

## Other rescued candidates (not fully ported)

- **`verusferro@covers` `niko`**: original rescued `niko.ts` `renderHair` strands. Porting would require adopting `Costume`/`niko`/`v1`/`Look` replacement-head, keeping **vocal tract intact**, no CHIMERA edit, honoring `niko`/`v1` licenses; **not ported here.**
- **`virtualkevin@codex/miku-voice` `miku`**: original rescued `anatomy3d.ts` `if(miku)`, `MIKU_BODY`. Porting requires `miku` head variant + hair, keeping tract/jaw; **not ported.**
- **`WZehan@main` `headwear`**: original rescued `HeadwearKind`,`sideStrand`,`HeadwearOverlay`,`anatomy3d`,`DuetPage`. Hair-as-accessory; not new head; **not ported.**
- **`CypherNaught-0x@self-oscillating-folds` `BROW_HAIRS`**: original rescued `anatomy3d.ts`. Eyebrow hairs; not scalp; **not ported.**
- **`sohlis@main`**: original rescued `fan-videos/build_videos.py`. Separate 2D PIL, **not CHIMERA head**; **not ported.**

**Re-enabling hair in Quimera / integrating fork heads is separate conscious work.** `chimera/` not editable. Hair feature itself remains **archived** (`docs/archive/hair.md`,`archive/layers/`); these are **rescued references + one adapted pure helper**, not a rendered hair layer.
