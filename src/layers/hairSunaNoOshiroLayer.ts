/**
 * Quimera-side hair layer integrating **`SunaNoOshiro` `renderHairLock`** (adapted in
 * `hairSunaNoOshiro.ts`) with upstream CHIMERA `wearHead`. NOT inside `chimera/`; CHIMERA not
 * edited. We render **wireframe-line hair** (`THREE.Line`, no mesh/card/shader/groom/follicle) on
 * the `Anatomy3D.headGroup` (`RigHead.head.headGroup` == `beams.group`, the same skull-fixed group
 * CHIMERA draws into, head-pose applied). NOT amplitude/viseme; lip-sync untouched. `kuzma`
 * geometry reproduced from `SunaNoOshiro/chimera-vocal-synth-fun@docs/song-from-video-workflow`
 * `anatomy3d.ts` (`style==="kuzma"`, color `#6ad8ff`, `group(fixed,...,1.35,0.92)`, `k` scale).
 *
 * Hair does NOT cover face/boca/labios/tracto: `kuzma` keeps forehead/temples open; `depthTest`
 * true; `depthWrite=false`; `renderOrder=2`; `frustumCulled=false`; `AdditiveBlending`. Hair is
 * skull-fixed (not jaw), not articulator-driven. NOT our previously-archived poor hair
 * (`archive/layers/hair.ts`). This is the integrated candidate; browser visual verification still
 * required (we can't assert on-screen result without a browser).
 */

import * as THREE from "three";
import { renderHairLock, type Vec3 } from "./hairSunaNoOshiro.ts";

/** `kuzma` hair color in the source fork. */
export const KUZMA_HAIR_COLOR = "#6ad8ff";

export interface KuzmaHairOptions {
  color?: string;
  /** opacity; source `group(...alpha=0.92)`. */
  opacity?: number;
  /** samples per Catmull-Rom segment; source `samplesPerSeg=16`. */
  samplesPerSeg?: number;
}

export interface HairLockLayer {
  readonly object: THREE.Group;
  setVisible(visible: boolean): void;
  dispose(): void;
}

/** `kuzma` `templeTendril` (source; left side only, not mirrored). */
const KUZMA_TEMPLE_TENDRIL: Vec3[] = [
  [5.1, 19.6, 3.2],
  [5.5, 18.2, 3.4],
  [5.8, 16.5, 3.5],
  [5.4, 14.8, 3.6],
  [4.8, 13.5, 3.5],
];

/** Build `kuzma` hair polylines (source geometry; `k`=`model.tract.scale`; `renderHairLock`). */
export function buildKuzmaHairLocks(scale: number, samplesPerSeg = 16): Vec3[][] {
  const k = scale || 1;
  const locks: Vec3[][] = [];

  // 0. signature temple tendril (left; `kuzma`, `freq2.2 amp.45 phase.4`)
  locks.push(renderHairLock(KUZMA_TEMPLE_TENDRIL, { freq: 2.2, amp: 0.45, phase: 0.4, samplesPerSeg, scale: k }));

  for (const side of [1, -1] as const) {
    // 1. crown & parietal: 3 locks/side
    for (let idx = 0; idx < 3; idx++) {
      const u = idx / 2;
      const xCrown = 3.2 - u * 4.5;
      const yCrown = 22.8 - u * 0.4;
      const zStart = 1.2 + u * 1.5;
      const xMid = 2.0 - u * 3.8;
      const zMid = 5.2 + u * 1.6;
      const crownLock: Vec3[] = [
        [xCrown, yCrown, side * zStart],
        [xCrown - 0.2, yCrown - 0.5, side * (zStart + 1.8)],
        [xMid, 19.6 - u * 0.4, side * zMid],
        [xMid - 0.4, 16.2 - u * 0.4, side * (zMid + 1.1)],
        [xMid - 0.5, 12.5, side * (zMid + 0.6)],
        [xMid - 0.5, 8.2, side * zMid],
      ];
      locks.push(renderHairLock(crownLock, {
        freq: 2.8 + (idx % 2) * 0.3, amp: 0.62 + (idx % 2) * 0.08,
        phase: idx * 1.3 + (side > 0 ? 0.3 : 1.8), samplesPerSeg, scale: k,
      }));
    }

    // 2. mid-lateral volume: 4 locks/side
    for (let idx = 0; idx < 4; idx++) {
      const u = idx / 3;
      const xCrown = 2.4 - u * 3.6;
      const yCrown = 22.5 + 0.3 * Math.sin(u * Math.PI);
      const xMid = 1.2 - u * 2.8;
      const zInner = 7.40 + 1.20 * Math.sin(u * Math.PI);
      const midLock: Vec3[] = [
        [xCrown, yCrown, side * (2.2 + u * 0.8)],
        [xCrown - 0.2, yCrown - 0.6, side * 4.8],
        [xMid + 0.1, 19.0 - u * 0.4, side * zInner],
        [xMid, 14.5 - u * 0.35, side * (zInner + 0.4)],
        [xMid - 0.2, 10.2 - u * 0.3, side * (zInner + 0.2)],
        [xMid - 0.4, 6.5, side * (zInner - 0.4)],
        [xMid - 0.5, 3.5, side * (zInner - 0.8)],
      ];
      locks.push(renderHairLock(midLock, {
        freq: 2.9 + (idx % 2) * 0.3, amp: 0.66 + (idx % 2) * 0.08,
        phase: idx * 1.4 + (side > 0 ? 0.2 : 1.9), samplesPerSeg, scale: k,
      }));
    }

    // 3. neck & shoulder cascades: 3 locks/side
    for (let idx = 0; idx < 3; idx++) {
      const u = idx / 2;
      const xCrown = -0.5 - u * 3.8;
      const yCrown = 22.2 - u * 0.6;
      const xMid = -1.5 - u * 3.8;
      const zRear = 6.4 - u * 0.8;
      const rearLock: Vec3[] = [
        [xCrown, yCrown, side * (1.5 + u * 0.8)],
        [xCrown - 0.4, yCrown - 0.5, side * 4.0],
        [xMid, 18.0 - u * 0.5, side * (zRear + 0.3)],
        [xMid - 0.3, 13.8 - u * 0.4, side * (zRear + 0.4)],
        [xMid - 0.4, 9.8 - u * 0.3, side * (zRear + 0.2)],
        [xMid - 0.4, 5.8, side * (zRear - 0.4)],
        [xMid - 0.3, 2.8, side * (zRear - 0.8)],
      ];
      locks.push(renderHairLock(rearLock, {
        freq: 2.7 + (idx % 2) * 0.3, amp: 0.64 + (idx % 2) * 0.08,
        phase: idx * 1.5 + (side > 0 ? 0.4 : 2.0), samplesPerSeg, scale: k,
      }));
    }
  }

  return locks.filter((p) => p.length >= 2);
}

/**
 * Create `kuzma` hair `THREE.Line`s inside `root` (caller passes CHIMERA `head.head.headGroup`).
 * `scale=model.tract.scale`. One `Line` per `renderHairLock`. `THREE.Group` returned.
 */
export function createKuzmaHair(root: THREE.Object3D, model: any, opts: KuzmaHairOptions = {}): HairLockLayer {
  const scale = model?.tract?.scale ?? 1;
  const color = new THREE.Color(opts.color ?? KUZMA_HAIR_COLOR);
  const opacity = opts.opacity ?? 0.92;
  const group = new THREE.Group();
  group.name = "quimera-hair-sunanooshiro-kuzma";

  const locks = buildKuzmaHairLocks(scale, opts.samplesPerSeg ?? 16);
  for (let i = 0; i < locks.length; i++) {
    const pts = locks[i];
    const positions = new Float32Array(pts.length * 3);
    for (let j = 0; j < pts.length; j++) {
      positions[3 * j] = pts[j][0];
      positions[3 * j + 1] = pts[j][1];
      positions[3 * j + 2] = pts[j][2];
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.computeBoundingSphere();
    const material = new THREE.LineBasicMaterial({
      color: color.clone(),
      transparent: true,
      opacity,
      depthTest: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const line = new THREE.Line(geometry, material);
    line.frustumCulled = false;
    line.renderOrder = 2;
    line.name = `kuzma-hair-lock-${i}`;
    group.add(line);
  }

  root.add(group);

  return {
    object: group,
    setVisible(visible: boolean) { group.visible = visible; },
    dispose() {
      root.remove(group);
      for (const child of group.children) {
        const line = child as THREE.Line;
        line.geometry?.dispose();
        (line.material as THREE.Material)?.dispose();
      }
      group.clear();
    },
  };
}
