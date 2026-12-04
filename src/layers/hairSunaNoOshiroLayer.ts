/**
 * Quimera-side hair layer integrating **`SunaNoOshiro`** styles (adapted `renderHairLock` in
 * `hairSunaNoOshiro.ts`) with upstream CHIMERA `wearHead`. NOT inside `chimera/`; CHIMERA not
 * edited. **Wireframe-line hair** (`THREE.Line`, no mesh/card/shader/groom/follicle) inside
 * `Anatomy3D.headGroup` (`RigHead.head.headGroup` == `beams.group`, skull-fixed, head-pose applied;
 * `drawing.mounted=true`). NOT amplitude/viseme; lip-sync untouched. **NOT mandatory**; `none`.
 *
 * `kuzma` reproduced faithfully from `SunaNoOshiro/...@docs/song-from-video-workflow` (`#6ad8ff`,
 * `group(fixed,1.35,.92)`, `k`). `kurgan`/`zhenya` receding + combed-back + chignon; `katya`
 * center-part + chignon + wraps + spiral (`#a29bfe`); `amil`/`ramil` short dark fade. `kurgan`
 * aliases `zhenya`; `amil`/`ramil` share short-fade. Original `Lines`→`THREE.Line`.
 */

import * as THREE from "three";
import type { HairStyle } from "../scene.ts";
import { renderHairLock, type Vec3 } from "./hairSunaNoOshiro.ts";

export type { HairStyle };

/** per-style default color (`kuzma` `#6ad8ff`, kurgan/zhenya `#f39c12`, katya `#a29bfe`, short dark). */
export const HAIR_STYLE_COLORS: Record<Exclude<HairStyle, "none">, string> = {
  kuzma: "#6ad8ff",
  kurgan: "#f39c12",
  zhenya: "#f39c12",
  katya: "#a29bfe",
  amil: "#2b1b12",
  ramil: "#2b1b12",
};

/** `kuzma` `templeTendril`. */
const KUZMA_TEMPLE_TENDRIL: Vec3[] = [
  [5.1, 19.6, 3.2], [5.5, 18.2, 3.4], [5.8, 16.5, 3.5], [5.4, 14.8, 3.6], [4.8, 13.5, 3.5],
];

export interface KuzmaHairOptions {
  color?: string;
  /** source `group(...alpha=0.92)`. */
  opacity?: number;
  /** source `samplesPerSeg=16`. */
  samplesPerSeg?: number;
}

export interface HairLockLayer {
  readonly object: THREE.Group;
  setVisible(visible: boolean): void;
  dispose(): void;
}

function curl(points: Vec3[], opts: { freq: number; amp: number; phase: number; samplesPerSeg: number; scale: number }): Vec3[] {
  return renderHairLock(points, opts);
}

/** `kuzma` (exact source `renderHairLock` calls + control points). */
export function buildKuzmaHairLocks(scale: number, samplesPerSeg = 16): Vec3[][] {
  const k = scale || 1;
  const locks: Vec3[][] = [];
  locks.push(curl(KUZMA_TEMPLE_TENDRIL, { freq: 2.2, amp: 0.45, phase: 0.4, samplesPerSeg, scale: k }));
  for (const side of [1, -1] as const) {
    for (let idx = 0; idx < 3; idx++) {                       // crown & parietal: 3/side
      const u = idx / 2, xCrown = 3.2 - u * 4.5, yCrown = 22.8 - u * 0.4, zStart = 1.2 + u * 1.5, xMid = 2.0 - u * 3.8, zMid = 5.2 + u * 1.6;
      locks.push(curl([
        [xCrown, yCrown, side * zStart], [xCrown - 0.2, yCrown - 0.5, side * (zStart + 1.8)], [xMid, 19.6 - u * 0.4, side * zMid],
        [xMid - 0.4, 16.2 - u * 0.4, side * (zMid + 1.1)], [xMid - 0.5, 12.5, side * (zMid + 0.6)], [xMid - 0.5, 8.2, side * zMid],
      ], { freq: 2.8 + (idx % 2) * 0.3, amp: 0.62 + (idx % 2) * 0.08, phase: idx * 1.3 + (side > 0 ? 0.3 : 1.8), samplesPerSeg, scale: k }));
    }
    for (let idx = 0; idx < 4; idx++) {                       // mid-lateral volume: 4/side
      const u = idx / 3, xCrown = 2.4 - u * 3.6, yCrown = 22.5 + 0.3 * Math.sin(u * Math.PI), xMid = 1.2 - u * 2.8, zInner = 7.40 + 1.20 * Math.sin(u * Math.PI);
      locks.push(curl([
        [xCrown, yCrown, side * (2.2 + u * 0.8)], [xCrown - 0.2, yCrown - 0.6, side * 4.8], [xMid + 0.1, 19.0 - u * 0.4, side * zInner],
        [xMid, 14.5 - u * 0.35, side * (zInner + 0.4)], [xMid - 0.2, 10.2 - u * 0.3, side * (zInner + 0.2)], [xMid - 0.4, 6.5, side * (zInner - 0.4)], [xMid - 0.5, 3.5, side * (zInner - 0.8)],
      ], { freq: 2.9 + (idx % 2) * 0.3, amp: 0.66 + (idx % 2) * 0.08, phase: idx * 1.4 + (side > 0 ? 0.2 : 1.9), samplesPerSeg, scale: k }));
    }
    for (let idx = 0; idx < 3; idx++) {                       // neck & shoulder cascades: 3/side
      const u = idx / 2, xCrown = -0.5 - u * 3.8, yCrown = 22.2 - u * 0.6, xMid = -1.5 - u * 3.8, zRear = 6.4 - u * 0.8;
      locks.push(curl([
        [xCrown, yCrown, side * (1.5 + u * 0.8)], [xCrown - 0.4, yCrown - 0.5, side * 4.0], [xMid, 18.0 - u * 0.5, side * (zRear + 0.3)],
        [xMid - 0.3, 13.8 - u * 0.4, side * (zRear + 0.4)], [xMid - 0.4, 9.8 - u * 0.3, side * (zRear + 0.2)], [xMid - 0.4, 5.8, side * (zRear - 0.4)], [xMid - 0.3, 2.8, side * (zRear - 0.8)],
      ], { freq: 2.7 + (idx % 2) * 0.3, amp: 0.64 + (idx % 2) * 0.08, phase: idx * 1.5 + (side > 0 ? 0.4 : 2.0), samplesPerSeg, scale: k }));
    }
  }
  return locks.filter((p) => p.length >= 2);
}

/** `kurgan`/`zhenya`: receding `zalisina` + sideburn + combed-back crown→nape + chignon (`#f39c12`). */
export function buildZhenyaHairLocks(scale: number, samplesPerSeg = 16): Vec3[][] {
  const k = scale || 1, out: Vec3[][] = [];
  // receding hairline contour + sideburn + ear→nape
  out.push([
    [5.2, 19.2, 0], [4.8, 19.1, 1.1], [4.1, 19.3, 2.2], [3.3, 19.6, 3.4], [2.6, 18.8, 4.4], [1.8, 17.2, 5.1], [1.0, 14.8, 5.3], [0.6, 12.0, 5.15],
  ].map((p) => [p[0] * k, p[1] * k, p[2] * k] as Vec3));
  for (const side of [1, -1] as const) {
    out.push([[5.5 * k, 17 * k, side * 3 * k], [5.2 * k, 15 * k, side * 4 * k], [5 * k, 12 * k, side * 4.5 * k]]);     // sideburn
    out.push([[5.1 * k, 18.5 * k, side * 3.5 * k], [4 * k, 18 * k, side * 5 * k], [3 * k, 15 * k, side * 5.5 * k], [2 * k, 12 * k, side * 5 * k]]); // behind ear→nape
    out.push(curl([[5.0, 18.5, side * 0.5], [4.0, 19.5, side * 1.5], [3.0, 18.8, side * 3.0], [1.5, 17.5, side * 4.0], [-1.0, 15.8, side * 3.5]], { freq: 1.8, amp: 0.3, phase: side > 0 ? 0.3 : 1.6, samplesPerSeg, scale: k }));
  }
  // midline crown hair contour apex→nape + combed-back sweep
  out.push([[5.1 * k, 19.3 * k, 0.5 * k], [4 * k, 19.8 * k, k], [3 * k, 19.6 * k, 1.2 * k], [1.5 * k, 19 * k, k], [0 * k, 18.5 * k, 0], [-2 * k, 17.5 * k, 0], [-3.8 * k, 18.5 * k, 2.5 * k], [-5.2 * k, 17 * k, k], [-5 * k, 14 * k, 0]]);
  out.push([[2 * k, 20 * k, 0], [0 * k, 19.5 * k, k], [-2 * k, 18.8 * k, k], [-4 * k, 17.5 * k, 0.5 * k], [-5.2 * k, 15 * k, 0]]); // combed back
  // chignon concentric + spiral
  for (const r of [1.45, 1.10, 0.78, 0.45]) { const ring: Vec3[] = []; for (let i = 0; i <= 28; i++) { const th = (i / 28) * Math.PI * 2; ring.push([-5.6 * k + -0.45 * Math.cos(th) * Math.cos(th) * k, 11.4 * k + Math.sin(th) * r * k, Math.cos(th) * r * 1.15 * k]); } out.push(ring); }
  return out.filter((p) => p.length >= 2);
}

/** `katya`: center-part + chignon bun + wraps + spiral + temple sweeps (`#a29bfe`). */
export function buildKatyaHairLocks(scale: number, samplesPerSeg = 16): Vec3[][] {
  const k = scale || 1, out: Vec3[][] = [];
  out.push([[5.5, 18.2, 0], [4.2, 20.6, 0], [2.2, 22.25, 0], [0.2, 22.9, 0], [-2.2, 21.8, 0], [-4.2, 19.2, 0], [-5.1, 15.5, 0]].map((p) => [p[0] * k, p[1] * k, p[2] * k] as Vec3)); // center part
  for (const side of [1, -1] as const) {
    const frontLock: Vec3[] = [[5.45, 18.15, 0.35], [5.1, 17.6, 1.9], [4.1, 16.9, 3.6], [2.2, 16.2, 4.95], [-0.2, 15.4, 5.5], [-2.6, 14.2, 5.2], [-4.4, 12.6, 4.1], [-5.4, 11.4, 2.0]];
    out.push(frontLock.map((p) => [p[0] * k, p[1] * k, p[2] * side * k] as Vec3)); // temple curtain→chignon
    out.push([[4.2, 20.5, 0.4], [3.4, 19.6, 2.5], [1.8, 18.4, 4.45], [-0.5, 16.9, 5.45], [-2.8, 15.1, 5.0], [-4.5, 13.1, 3.6], [-5.45, 11.5, 1.6]].map((p) => [p[0] * k, p[1] * k, p[2] * side * k] as Vec3));
    out.push([[2.2, 22.15, 0.45], [1.3, 21.2, 2.9], [-0.4, 19.6, 4.85], [-2.4, 17.5, 5.15], [-4.2, 15.0, 4.1], [-5.35, 12.2, 2.1]].map((p) => [p[0] * k, p[1] * k, p[2] * side * k] as Vec3));
    out.push([[0.2, 22.85, 0.45], [-0.7, 21.8, 2.9], [-2.1, 19.9, 4.65], [-3.7, 17.4, 4.5], [-4.9, 14.5, 3.2], [-5.5, 11.8, 1.5]].map((p) => [p[0] * k, p[1] * k, p[2] * side * k] as Vec3));
    out.push([[-2.2, 21.7, 0.45], [-3.1, 20.4, 2.6], [-4.2, 18.2, 3.85], [-5.1, 15.4, 3.1], [-5.55, 12.4, 1.6]].map((p) => [p[0] * k, p[1] * k, p[2] * side * k] as Vec3));
  }
  // chignon bun + concentric + spiral
  const bx = -5.6 * k, by = 11.4 * k;
  for (const rBun of [1.45, 1.10, 0.78, 0.45]) { const ring: Vec3[] = []; for (let i = 0; i <= 28; i++) { const th = (i / 28) * Math.PI * 2; ring.push([bx - 0.45 * Math.cos(th) * Math.cos(th) * k, by + Math.sin(th) * rBun * k, Math.cos(th) * rBun * 1.15 * k]); } out.push(ring); }
  for (const rot of [0.2, -0.2]) { const sp: Vec3[] = []; for (let i = 0; i <= 32; i++) { const u = i / 32, th = u * Math.PI * 3.5 + rot, rad = (0.28 + 1.15 * u) * k; sp.push([bx - (1.0 - 0.6 * u) * k, by + Math.sin(th) * rad, Math.cos(th) * rad * 1.15]); } out.push(sp); }
  return out.filter((p) => p.length >= 2);
}

/** `amil`/`ramil`: short dark fade + crisp front hairline (+side tuck). */
export function buildShortFadeHairLocks(scale: number, sideMode: "amil" | "ramil" = "amil"): Vec3[][] {
  const k = scale || 1, out: Vec3[][] = [];
  const hairline: Vec3[] = [[5.5, 18.5, 0], [5.2, 18.2, 1.0], [4.8, 18.0, 1.8], [4.2, 18.2, 2.6], [3.6, 18.0, 3.2], [2.8, 17.5, 3.8], [2.0, 16.5, 4.2]].map((p) => [p[0] * k, p[1] * k, p[2] * k] as Vec3);
  out.push(hairline);
  for (const side of [1, -1] as const) {
    out.push([[5.4, 18.3, side * 0.5], [5.2, 17.5, side * 1.5], [4.9, 16.5, side * 2.2], [4.6, 15.5, side * 2.6], [4.4, 14.5, side * 2.4]].map((p) => [p[0] * k, p[1] * k, p[2] * k] as Vec3));
    out.push([[3.0, 19.2, side * 1.5], [1.5, 18.8, side * 2.5], [0.0, 18.2, side * 3.0], [-1.5, 17.2, side * 2.8]].map((p) => [p[0] * k, p[1] * k, p[2] * k] as Vec3));
  }
  // short upright spikes + crown cap arcs (sideMode mirrored asymmetry for ramil)
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI, x = 4.5 * Math.cos(a), z = 4.5 * Math.sin(a); out.push([[x * k, 19.5 * k, z * k], [x * k, 21 * k, z * k]]); }
  if (sideMode === "ramil") out.push([[-1 * k, 20 * k, 1 * k], [-2 * k, 19 * k, 1.5 * k]]);
  return out.filter((p) => p.length >= 2);
}

/** Build hair locks for `style`. `none`→[]. `kurgan`→`zhenya`, `amil`/`ramil`→short fade. */
export function buildHairLocks(style: HairStyle, scale: number, samplesPerSeg = 16): Vec3[][] {
  switch (style) {
    case "none": return [];
    case "kuzma": return buildKuzmaHairLocks(scale, samplesPerSeg);
    case "kurgan":
    case "zhenya": return buildZhenyaHairLocks(scale, samplesPerSeg);
    case "katya": return buildKatyaHairLocks(scale, samplesPerSeg);
    case "amil": return buildShortFadeHairLocks(scale, "amil");
    case "ramil": return buildShortFadeHairLocks(scale, "ramil");
    default: return [];
  }
}

/** `kuzma` alias kept. */
export const buildKuzmaHair = buildKuzmaHairLocks;

/**
 * Create `style` hair `THREE.Line`s inside `root` (caller passes CHIMERA `head.head.headGroup`).
 * `scale=model.tract.scale`. `none`→empty group (still added). `style` default `kuzma`.
 */
export function createHair(root: THREE.Object3D, model: any, opts: KuzmaHairOptions & { style?: HairStyle } = {}): HairLockLayer {
  const style: HairStyle = opts.style ?? "kuzma";
  const scale = model?.tract?.scale ?? 1;
  const colorName = style === "none" ? "#6ad8ff" : HAIR_STYLE_COLORS[style];
  const color = new THREE.Color(opts.color ?? colorName);
  const opacity = opts.opacity ?? 0.92;
  const group = new THREE.Group();
  group.name = `quimera-hair-sunanooshiro-${style}`;

  const locks = buildHairLocks(style, scale, opts.samplesPerSeg ?? 16);
  for (let i = 0; i < locks.length; i++) {
    const pts = locks[i];
    const positions = new Float32Array(pts.length * 3);
    for (let j = 0; j < pts.length; j++) { positions[3 * j] = pts[j][0]; positions[3 * j + 1] = pts[j][1]; positions[3 * j + 2] = pts[j][2]; }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.computeBoundingSphere();
    const material = new THREE.LineBasicMaterial({ color: color.clone(), transparent: true, opacity, depthTest: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const line = new THREE.Line(geometry, material);
    line.frustumCulled = false; line.renderOrder = 2; line.name = `${style}-hair-lock-${i}`;
    group.add(line);
  }

  root.add(group);
  return {
    object: group,
    setVisible(visible: boolean) { group.visible = visible; },
    dispose() { root.remove(group); for (const child of group.children) { const line = child as THREE.Line; line.geometry?.dispose(); (line.material as THREE.Material)?.dispose(); } group.clear(); },
  };
}

/** `kuzma` alias. */
export function createKuzmaHair(root: THREE.Object3D, model: any, opts: KuzmaHairOptions = {}): HairLockLayer {
  return createHair(root, model, { ...opts, style: "kuzma" });
}
