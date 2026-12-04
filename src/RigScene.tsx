/**
 * RigScene — Renders CHIMERA performers in a shared Three.js scene with interactive OrbitControls.
 *
 * Capabilities:
 *  - 1 or 2 performers with individual voices and 3D CHIMERA heads.
 *  - BODYSTYLE ARCHIVADO: el cuerpo visual ("vocal" fantasma), la ropa y el pelo fueron archivados
 *    (`archive/`, `docs/archive/`) y NO se renderizan ni se pueden elegir. Solo se muestra la
 *    cabeza anatómica de CHIMERA. El rig de cuerpo sigue montado internamente (lo exige
 *    `wearHead`) pero `view.group.visible = false`. `bodyStyle` ya no es una opción.
 *  - ESTILO DE CABEZA: se exponen TODOS los `HEAD_LOOKS` de CHIMERA (`HEAD_LOOK_NAMES`):
 *    `classic`, `skinned`, `vocal`, `outside`. El aprobado por defecto es `vocal`: la cabeza
 *    anatómica con los labios articulando la voz, no una animación de visemas genérica.
 *  - Interactive 3D camera (OrbitControls): rotate, zoom, and pan around the performers.
 *  - Emotion & intention transitions (curious, emphatic, thoughtful, agreement, etc.).
 *  - Interlocutor gaze tracking: listeners turn toward speakers.
 *  - Live articulatory lip-sync + telemetry for the active speaker.
 */

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { TelemetryMessage } from "@chimera/wasm/../../src/worklet/protocol.ts";
import { engine } from "@chimera/audio/AudioEngine.ts";
import { useStore } from "@chimera/ui/store.ts";
import type { Character, PostureHint } from "./scene.ts";
import { POSTURE_PRESETS, listeningPose, lerpPose, clonePose } from "./poses.ts";
import type { Pose } from "@chimera/rig/pose.ts";
import { createHair, type HairLockLayer } from "./layers/hairSunaNoOshiroLayer.ts";

/** Todos los estilos de cabeza disponibles en CHIMERA (`HEAD_LOOKS`); no se filtra ninguno. */
export type HeadLookName = "classic" | "vocal" | "skinned" | "outside";

/** Lista canónica de todos los estilos de cabeza, para poblar selectores sin restringir. */
export const HEAD_LOOK_NAMES: readonly HeadLookName[] = ["classic", "skinned", "vocal", "outside"];

export interface RigSceneHandle {
  resetCamera: () => void;
}

export interface RigSceneProps {
  characters: Character[];
  activeCharacterId: string | null;
  activePosture?: PostureHint;
  speaking: boolean;
  headLook?: HeadLookName;
  className?: string;
}

interface PerformerInstance {
  id: string;
  group: THREE.Group;
  rig: any;
  model: any;
  head: any;
  view: any;
  /** Pelo OPCIONAL `SunaNoOshiro` (`renderHairLock`, `THREE.Line`, Quimera-side, no CHIMERA edit); `none`. */
  hair: HairLockLayer;
  skinned: Float32Array;
  currentPose: Pose;
  targetPose: Pose;
  baseTurn: number;
}

// ────────────────────────────────────────────── Component ─────────────────────

export const RigScene = forwardRef<RigSceneHandle, RigSceneProps>(function RigScene(
  {
    characters,
    activeCharacterId,
    activePosture = "attentive",
    speaking,
    headLook = "vocal",
    className,
  },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const resetCameraRef = useRef<(() => void) | null>(null);

  useImperativeHandle(ref, () => ({
    resetCamera: () => {
      resetCameraRef.current?.();
    },
  }));

  // Live refs for animation loop
  const charactersRef = useRef(characters);
  charactersRef.current = characters;
  const activeCharRef = useRef(activeCharacterId);
  activeCharRef.current = activeCharacterId;
  const activePostureRef = useRef(activePosture);
  activePostureRef.current = activePosture;
  const speakingRef = useRef(speaking);
  speakingRef.current = speaking;
  const headLookRef = useRef(headLook);
  headLookRef.current = headLook;

  // La escena solo se reconstruye si cambia algo estructural. (bodyStyle/ropa archivados; pelo `hair`.)
  const sceneStructureKey = useMemo(
    () =>
      JSON.stringify(
        characters.map((c) => ({
          id: c.id,
          body: c.body,
          stageX: c.stageX,
          hair: c.hair ?? "none",
        }))
      ),
    [characters]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let performers: PerformerInstance[] = [];
    let animId = 0;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 5, 5000);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 40;
    controls.maxDistance = 650;
    controls.enablePan = true;
    controls.panSpeed = 0.8;
    controls.rotateSpeed = 0.8;

    let lastTele: TelemetryMessage | null = null;
    const unsubTele = engine.onTelemetry((t) => {
      lastTele = t;
    });

    async function initScene() {
      const [
        { Rig },
        { wearHead, HEAD_LOOKS },
        { RigView },
        { VoiceModel },
        { PRESETS: BODY_PRESETS },
        { REST_ARTIC },
      ] = await Promise.all([
        import("@chimera/rig/rig.ts"),
        import("@chimera/rig/head.ts"),
        import("@chimera/rig/view.ts"),
        import("@chimera/ui/analysis.ts"),
        import("@chimera/ui/body.ts"),
        import("@chimera/ui/render/anatomy3d.ts"),
      ]);

      const rigUrl = new URL("../chimera/src/rig/body.rig.bin", import.meta.url).href;
      const chars = charactersRef.current;
      const isDual = chars.length > 1;

      const defaultTarget = new THREE.Vector3();
      const defaultPosition = new THREE.Vector3();

      // Encuadre desde los bounds reales de cuerpo + cabeza. La cabeza llega a y ≈ 92, no a 142;
      // un target fijo alto deja a los personajes en la franja inferior del canvas.
      // El tramo final de las piernas se desvanece en el shader: no debe achicar la figura.
      const updateCameraFrame = () => {
        if (!performers.length) return;
        const box = new THREE.Box3();
        for (const p of performers) box.expandByObject(p.group);
        box.min.y = Math.max(box.min.y, -10);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const halfFov = THREE.MathUtils.degToRad(camera.fov) * 0.5;
        const margin = 1.22;
        const distance = Math.max(
          (size.y * margin) / (2 * Math.tan(halfFov)),
          (size.x * margin) / (2 * Math.tan(halfFov) * camera.aspect)
        );
        // El centro X es la media de las posiciones de escenario: simétrico aunque una cabeza sea
        // más ancha que la otra. La cámara queda en ese mismo X, sin desplazamiento lateral: un
        // pequeño offset acercaba al personaje derecho y lo hacía más grande y más brillante.
        const stageX = performers.reduce((sum, p) => sum + p.group.position.x, 0) / performers.length;
        defaultTarget.set(stageX, center.y, center.z);
        defaultPosition.set(stageX, center.y + distance * 0.015, center.z + distance);
      };

      const applyCameraReset = () => {
        updateCameraFrame();
        camera.position.copy(defaultPosition);
        controls.target.copy(defaultTarget);
        controls.update();
      };
      resetCameraRef.current = applyCameraReset;

      const lookConfig = HEAD_LOOKS[headLookRef.current] ?? HEAD_LOOKS.vocal;

      for (let i = 0; i < chars.length; i++) {
        if (disposed) return;
        const ch = chars[i];
        const rig = await Rig.load(rigUrl);
        const voiceBody = BODY_PRESETS[ch.body] ?? BODY_PRESETS.female;
        const model = new VoiceModel(voiceBody, 48000);

        const head = wearHead(rig, model, { look: lookConfig });
        const view = new RigView(rig);

        // BODYSTYLE ARCHIVADO: el rig se monta (lo exige `wearHead`) pero el cuerpo no se dibuja.
        view.group.visible = false;
        view.showBones = false;

        // PELO OPCIONAL por personaje (`ch.hair`, default `none`): `SunaNoOshiro` estilos
        // (`kuzma/kurgan/zhenya/katya/amil/ramil`) renderHairLock THREE.Line, skull-fixed, no
        // tapa cara/labios. Quimera-side; no se edita `chimera/`. `none` = sin pelo.
        const hair = createHair(head.head.headGroup, model, { style: ch.hair ?? "none", opacity: 0.92 });

        // Position on stage
        const defaultX = isDual ? (i === 0 ? -48 : 48) : 0;
        const posX = ch.stageX ?? defaultX;
        const baseTurn = isDual ? (posX < 0 ? -12 : 12) : 0;

        const group = new THREE.Group();
        group.add(view.group, head.mount);
        group.position.set(posX, 0, 0);
        scene.add(group);

        const initialPose = clonePose(POSTURE_PRESETS.neutral);
        initialPose.body.turn = baseTurn;
        rig.pose(initialPose);
        const skinned = new Float32Array(3 * rig.n);
        rig.skin(skinned);

        const pInstance: PerformerInstance = {
          id: ch.id,
          group,
          rig,
          model,
          head,
          view,
          hair,
          skinned,
          currentPose: clonePose(initialPose),
          targetPose: clonePose(initialPose),
          baseTurn,
        };

        performers.push(pInstance);
      }

      sizeRenderer();

      let framed = false;
      let breathT = 0;
      let last = performance.now();
      let lastAppliedLook = headLookRef.current;

      renderer.setAnimationLoop((now) => {
        const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
        last = now;
        breathT += dt;

        // Dynamic headLook switch
        const currentLook = headLookRef.current;
        if (currentLook !== lastAppliedLook) {
          lastAppliedLook = currentLook;
          const targetLook = HEAD_LOOKS[currentLook] ?? HEAD_LOOKS.vocal;
          for (const p of performers) {
            p.head.setLook(targetLook);
            p.view.toneChanged();
          }
        }

        controls.update();

        const activeId = activeCharRef.current;
        const isSpeaking = speakingRef.current;
        const postureKey = activePostureRef.current ?? "attentive";
        const hasSpeaker = isSpeaking && activeId !== null;

        for (let i = 0; i < performers.length; i++) {
          const p = performers[i];
          const isCurrentSpeaker = hasSpeaker && p.id === activeId;
          const isSolo = performers.length === 1;

          // Compute target posture based on emotion / intent
          let target: Pose;
          if (isCurrentSpeaker) {
            target = clonePose(POSTURE_PRESETS[postureKey] ?? POSTURE_PRESETS.attentive);
            target.body.turn += p.baseTurn * 0.5;

            // Expressive speech oscillations based on attitude
            if (postureKey === "agreement") {
              target.neck.flex += Math.sin(breathT * 1.8 * Math.PI * 2) * 2.8;
            } else if (postureKey === "emphatic") {
              target.neck.flex += Math.sin(breathT * 0.9 * Math.PI * 2) * 2.2;
              target.spine.flex += Math.sin(breathT * 0.9 * Math.PI * 2) * 1.0;
            } else if (postureKey === "curious") {
              target.neck.bend += Math.sin(breathT * 0.3 * Math.PI * 2) * 2.0;
            } else {
              target.neck.flex += Math.sin(breathT * 0.35 * Math.PI * 2) * 1.5;
              target.spine.flex += Math.sin(breathT * 0.7 * Math.PI * 2) * 0.6;
            }
          } else if (hasSpeaker && !isSolo) {
            // Listener turns toward interlocutor
            const otherIndex = performers.findIndex((x) => x.id === activeId);
            const side: -1 | 1 = otherIndex > i ? 1 : -1;
            target = listeningPose(side);
            target.body.turn += p.baseTurn;
            target.spine.flex += Math.sin(breathT * 0.4 * Math.PI * 2) * 0.3;
          } else {
            // Resting state
            target = clonePose(POSTURE_PRESETS.neutral);
            target.body.turn += p.baseTurn;
            target.spine.flex += Math.sin(breathT * 0.45 * Math.PI * 2) * 0.4;
          }

          // Smooth frame-by-frame interpolation
          p.currentPose = lerpPose(p.currentPose, target, Math.min(1, dt * 4.5));
          p.rig.pose(p.currentPose);
          p.rig.skin(p.skinned);

          // Articulation: only active speaker moves speech articulators
          const store = useStore.getState();
          const artic = isCurrentSpeaker && store.started ? store.artic : REST_ARTIC;
          const tele = isCurrentSpeaker ? lastTele : null;

          p.head.update(camera, artic, tele, dt);
          p.head.face(p.skinned, p.view.posed);
          p.view.update();
        }

        // Los bounds ya están actualizados por el primer frame (el view rellena su geometría aquí).
        if (!framed) {
          framed = true;
          applyCameraReset();
        }

        renderer.render(scene, camera);
      });
    }

    initScene().catch((err) => {
      console.error("[RigScene] Initialization failed:", err);
    });

    function sizeRenderer() {
      const c = canvasRef.current;
      if (!c) return;
      const w = c.clientWidth,
        h = c.clientHeight;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      for (const p of performers) {
        p.head.resize(w, h);
      }
    }

    const ro = new ResizeObserver(sizeRenderer);
    ro.observe(canvas);

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      renderer.setAnimationLoop(null);
      controls.dispose();
      unsubTele();
      ro.disconnect();
      for (const p of performers) {
        p.hair.dispose();
        p.head.dispose();
        p.view.dispose();
        p.model.dispose?.();
        scene.remove(p.group);
      }
      renderer.dispose();
    };
  }, [sceneStructureKey]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: "100%", height: "100%", display: "block", cursor: "grab" }}
      aria-label="Escena 3D interactiva: arrastra para orbitar la cámara"
    />
  );
});