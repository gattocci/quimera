/**
 * Adapted `renderHairLock` from `SunaNoOshiro/chimera-vocal-synth-fun`.
 *
 * Source (NOT inside `chimera/`, NOT a modification of CHIMERA): fork
 * `SunaNoOshiro/chimera-vocal-synth-fun`, branch `docs/song-from-video-workflow`, commit recorded
 * in `archive/rescued-hair/sunanooshiro__chimera-vocal-synth-fun/RESCUED.md`,
 * `src/ui/render/anatomy3d.ts` lines ~1150-1218 (`const renderHairLock`). Rescued verbatim in
 * `archive/rescued-hair/sunanooshiro__chimera-vocal-synth-fun/original/`.
 *
 * ORIGINAL: true 3D spiral corkscrew curl along a Catmull-Rom spline; Frenet–Darboux orthogonal
 * frame; per-point `freq`,`amp`,`phase`,`samplesPerSeg`; harmonic `c1=cos(th)+0.18cos(2th)`,
 * `s1=sin(th)+0.18sin(2th)`; taper `0.70+0.40 sin(u^0.85 π)`; `amp=amp*taper`; `k` scale; emitted
 * to CHIMERA `Lines` `L.p(...); L.end();`. Hair itself was `wireframe-line hair` on CHIMERA
 * `Anatomy3D`, NOT `THREE.LineSegments`, no hair mesh/card/shader/groom/follicle.
 *
 * ADAPTATION for Quimera (NOT rendered; hair remains archived; `chimera/` untouched):
 * - no `Lines` dependency: returns `Vec3[]` (and `renderHairLockFlat()` -> `number[]`);
 * - no `L.end()`; caller builds `THREE.Line` / `THREE.LineSegments` / `Beams`;
 * - no `k` closure; `options.scale` (default 1); `points` NOT pre-scaled by body `k`;
 * - `L.p((p+disp)*k,...)` -> `(p + disp) * scale`;
 * - no `group(...)`, no `style`, no `HeadStyle`, no CHIMERA `HEAD_LOOKS`, no lip-sync changes;
 *   **must not cover face/boca/labios/tracto**; do not derive anything from audio amplitude; do
 *   not touch CHIMERA. Original `L.end()` -> one returned polyline;
 * - control-point coordinates remain CHIMERA head/body `cm` (caller supplies `scale`, e.g. rig
 *   `model.tract.scale`); output finite `Vec3[]`; `n<2` or `total<2` -> `[]`.
 *
 * LICENSE/ATTRIBUTION: upstream CHIMERA is MIT; this fork adds style code without a separate
 * fork license in the rescued snapshot. `renderHairLock` adapted with attribution; verify reuse
 * with the author. No assets. See `archive/rescued-hair/ATTRIBUTION-LICENSES.md`.
 */

export type Vec3 = [number, number, number];

export interface RenderHairLockOptions {
  /** curls per control segment (original `freq`). */
  freq: number;
  /** displacement amplitude in same units as `controlPts` before `scale` (original `amp`). */
  amp: number;
  /** phase offset in radians (original `phase`). */
  phase: number;
  /** samples per Catmull-Rom segment; default 18 (original `samplesPerSeg ?? 18`). */
  samplesPerSeg?: number;
  /** output scale applied last; default 1. Original used CHIMERA body `k`. */
  scale?: number;
}

const DEFAULT_SAMPLES_PER_SEG = 18;

/** Build the Catmull-Rom spine exactly as the original (p0=clamped i-1, p3=clamped i+2; startS=i===0?0:1). */
function catmullRomSpine(controlPts: readonly Vec3[], samples: number): Vec3[] {
  const n = controlPts.length;
  const spine: Vec3[] = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = controlPts[Math.max(0, i - 1)];
    const p1 = controlPts[i];
    const p2 = controlPts[i + 1];
    const p3 = controlPts[Math.min(n - 1, i + 2)];
    const startS = i === 0 ? 0 : 1;
    for (let s = startS; s <= samples; s++) {
      const t = s / samples;
      const t2 = t * t, t3 = t2 * t;
      const x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      const z = 0.5 * (2 * p1[2] + (-p0[2] + p2[2]) * t + (2 * p0[2] - 5 * p1[2] + 4 * p2[2] - p3[2]) * t2 + (-p0[2] + 3 * p1[2] - 3 * p2[2] + p3[2]) * t3);
      spine.push([x, y, z]);
    }
  }
  return spine;
}

/**
 * Render a true 3D spiral corkscrew curl along a Catmull-Rom spline (Frenet–Darboux frame).
 * Returns the curl polyline as `Vec3[]` (original emitted `L.p` + `L.end`). `[]` if `n<2` or
 * fewer than 2 spine points. Pure; no THREE, no CHIMERA, no audio. Adapted from SunaNoOshiro.
 */
export function renderHairLock(controlPts: readonly Vec3[], options: RenderHairLockOptions): Vec3[] {
  const samples = options.samplesPerSeg ?? DEFAULT_SAMPLES_PER_SEG;
  const n = controlPts.length;
  if (n < 2) return [];

  const spine = catmullRomSpine(controlPts, samples);
  const total = spine.length;
  if (total < 2) return [];

  const scale = options.scale ?? 1;
  const out: Vec3[] = [];

  for (let j = 0; j < total; j++) {
    const u = j / (total - 1);
    const p = spine[j];
    const pPrev = spine[Math.max(0, j - 1)];
    const pNext = spine[Math.min(total - 1, j + 1)];

    // tangent
    let tx = pNext[0] - pPrev[0], ty = pNext[1] - pPrev[1], tz = pNext[2] - pPrev[2];
    const tLen = Math.hypot(tx, ty, tz) || 1;
    tx /= tLen; ty /= tLen; tz /= tLen;

    // up reference vector
    const ux = Math.abs(ty) > 0.9 ? 1 : 0, uy = Math.abs(ty) > 0.9 ? 0 : 1, uz = 0;
    // normal = up cross tangent
    let nx = uy * tz - uz * ty, ny = uz * tx - ux * tz, nz = ux * ty - uy * tx;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    nx /= nLen; ny /= nLen; nz /= nLen;
    // binormal = tangent cross normal
    const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;

    const th = u * options.freq * Math.PI * 2 + options.phase;
    // true 3D corkscrew ringlet with natural harmonic distortion
    const c1 = Math.cos(th) + 0.18 * Math.cos(2 * th);
    const s1 = Math.sin(th) + 0.18 * Math.sin(2 * th);
    // envelope: full body in middle, natural taper at root & tip
    const taper = 0.70 + 0.40 * Math.sin(Math.pow(u, 0.85) * Math.PI);
    const amp = options.amp * taper;

    const dispX = amp * (c1 * nx + s1 * bx);
    const dispY = amp * (c1 * ny + s1 * by);
    const dispZ = amp * (c1 * nz + s1 * bz);

    out.push([
      (p[0] + dispX) * scale,
      (p[1] + dispY) * scale,
      (p[2] + dispZ) * scale,
    ]);
  }

  return out;
}

/** Same as `renderHairLock`, flattened `xyzxyz…` for `THREE.BufferGeometry`/`LineSegments`. */
export function renderHairLockFlat(controlPts: readonly Vec3[], options: RenderHairLockOptions): number[] {
  const pts = renderHairLock(controlPts, options);
  const flat: number[] = new Array(pts.length * 3);
  for (let i = 0; i < pts.length; i++) {
    flat[3 * i] = pts[i][0];
    flat[3 * i + 1] = pts[i][1];
    flat[3 * i + 2] = pts[i][2];
  }
  return flat;
}
