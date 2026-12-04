/**
 * Quimera scene format — serializable description of a scene and its performers.
 *
 * Capabilities:
 * - Full character customization (voice body, base pitch f0, dialect, accent color, stageX).
 *   NOTA: `body` aquí es el preset de VOZ / rig de CHIMERA ("male" | "female" | "child"), NO un
 *   estilo visual. `bodyStyle` y `layers` (ropa) fueron ARCHIVADOS (ver
 *   `archive/` + `docs/archive/`): no se renderizan ni se pueden elegir. Solo se muestra la
 *   cabeza anatómica de CHIMERA; el estilo de cabeza se elige entre todos los `HEAD_LOOKS`
 *   disponibles (ver `RigScene`). Pelo **opcional** por `Character.hair` (`HairStyle`, default
 *   `none`, no obligatorio; `kuzma…ramil` `SunaNoOshiro`, ver `docs/rescued-hair/INTEGRATED.md`).
 *   Los JSON antiguos con `bodyStyle`/`stageBodyStyle`/`layers` se siguen leyendo: esos campos
 *   se ignoran, nunca se reactivan.
 * - Rich dialogue lines with posture/feeling hints and precise pause/beat timings.
 * - Global stage appearance: atmosphere "void" | "grid" | "spotlight".
 */

import type { Lang, DialectPreset } from "@chimera/wasm/engine.ts";
import type { BodyName } from "@chimera/wasm/../../src/worklet/protocol.ts";

// ──────────────────────────────────────────── types ──────────────────────────

/** Preset de voz / rig de CHIMERA. NO es estilo visual. */
export type BodyPreset = BodyName; // "male" | "female" | "child"

/**
 * Pelo por personaje (NO obligatorio; default `none`). Estilos `SunaNoOshiro` `kuzma…ramil`
 * integrados como overlay `THREE.Line`, Quimera-side; **no se edita `chimera/`**. `layers`/ropa/
 * `bodyStyle` siguen archivados. `none` = sin pelo. `HEAD_LOOKS` de cabeza aparte.
 */
export type HairStyle =
  | "none"
  | "kuzma"
  | "kurgan"
  | "zhenya"
  | "katya"
  | "amil"
  | "ramil";

export const HAIR_STYLES: readonly HairStyle[] = [
  "none", "kuzma", "kurgan", "zhenya", "katya", "amil", "ramil",
];

/** Stage visual atmosphere / backdrop. */
export type StageAtmosphere = "void" | "grid" | "spotlight";

/** A character defined in the scene roster. */
export interface Character {
  /** Unique within the scene. */
  id: string;
  /** Display name shown in the scene. */
  name: string;
  /** Preset de voz / rig de CHIMERA. NO es estilo visual del cuerpo. */
  body: BodyPreset;
  /** Language and dialect used when speaking. */
  lang: Lang;
  dialectPreset?: DialectPreset;
  /** Custom baseline pitch in Hz (optional). */
  f0?: number;
  /** Accent color in hex for visual distinction (e.g. #4fb6f2, #ffb347). */
  color?: string;
  /** Position on stage X-axis in body cm (-80 to 80). */
  stageX?: number;
  /** Pelo opcional por personaje. default `none`. `kuzma…ramil` `SunaNoOshiro`; sin pelo `none`. */
  hair?: HairStyle;
}

/** Posture and emotion hints for performers. */
export type PostureHint =
  | "neutral"
  | "attentive"
  | "relaxed"
  | "gesturing"
  | "curious"
  | "emphatic"
  | "thoughtful"
  | "agreement";

/** A single line of dialogue assigned to a character. */
export interface SceneLine {
  characterId: string;
  text: string;
  /** Override the character's default language for this line only. */
  lang?: Lang;
  dialectPreset?: DialectPreset;
  /** Emotional posture or attitude during this line. */
  posture?: PostureHint;
  /** Pause (seconds) to wait before speaking this line. */
  pauseBefore?: number;
}

/** A beat of silence between sections with an optional label. */
export interface SceneBeat {
  kind: "beat";
  label?: string;
  durationS: number;
}

export type SceneEvent = SceneLine | SceneBeat;

/** The root scene document. */
export interface Scene {
  version: 1;
  title: string;
  stageAtmosphere?: StageAtmosphere;
  characters: Character[];
  events: SceneEvent[];
}

// ──────────────────────────────────────────── helpers ────────────────────────

export function isLine(e: SceneEvent): e is SceneLine {
  return !("kind" in e);
}

export function isBeat(e: SceneEvent): e is SceneBeat {
  return "kind" in e && e.kind === "beat";
}

export function getCharacter(scene: Scene, id: string): Character {
  const ch = scene.characters.find((c) => c.id === id);
  if (!ch) throw new Error(`Scene: unknown character "${id}"`);
  return ch;
}

export function lineVoiceParams(scene: Scene, line: SceneLine): {
  lang: Lang;
  dialectPreset: DialectPreset | undefined;
} {
  const ch = getCharacter(scene, line.characterId);
  return {
    lang: line.lang ?? ch.lang,
    dialectPreset: line.dialectPreset ?? ch.dialectPreset,
  };
}

const BODY_PRESETS = ["male", "female", "child"] as const;

/**
 * Validates untrusted parsed JSON data as a valid Scene.
 *
 * `bodyStyle`, `stageBodyStyle`, `layers` (ropa) fueron archivados: si aparecen en un JSON
 * antiguo se IGNORAN sin error; nunca se reactiva cuerpo ni ropa. Pelo por `hair`. `body` sigue siendo
 * el preset de VOZ de CHIMERA (male/female/child), no un estilo visual.
 */
export function validateScene(data: unknown): Scene {
  if (!data || typeof data !== "object") {
    throw new Error("El documento de escena debe ser un objeto JSON válido.");
  }

  const d = data as Partial<Scene> & Record<string, unknown>;

  if (d.version !== 1) {
    throw new Error(`Versión de escena no compatible: ${String(d.version)}. Se requiere versión 1.`);
  }

  if (typeof d.title !== "string" || !d.title.trim()) {
    throw new Error("La escena debe tener un campo 'title' de tipo texto no vacío.");
  }

  if (!Array.isArray(d.characters) || d.characters.length === 0) {
    throw new Error("La escena debe incluir al menos un personaje en 'characters'.");
  }

  const characterIds = new Set<string>();
  for (const c of d.characters as Array<Partial<Character> & Record<string, unknown>>) {
    if (!c || typeof c !== "object") throw new Error("Cada personaje debe ser un objeto.");
    if (typeof c.id !== "string" || !c.id.trim()) throw new Error("Cada personaje debe tener un 'id' único.");
    if (characterIds.has(c.id)) throw new Error(`ID de personaje duplicado: "${c.id}".`);
    characterIds.add(c.id);

    if (typeof c.name !== "string" || !c.name.trim()) throw new Error(`El personaje "${c.id}" debe tener un 'name'.`);
    if (!BODY_PRESETS.includes(c.body as (typeof BODY_PRESETS)[number])) {
      throw new Error(`Cuerpo inválido "${String(c.body)}" en personaje "${c.id}". Opciones: male, female, child.`);
    }
    // NOTA: `bodyStyle`, `layers` (ropa) son legacy archivados: se IGNORAN y se quitan.
    delete c.bodyStyle;
    delete c.layers;
    // `hair` por personaje es OPCIONAL: default `none`; `kuzma…ramil` `SunaNoOshiro`. No obligatorio.
    if (c.hair !== undefined && !HAIR_STYLES.includes(c.hair)) {
      throw new Error(`Pelo inválido "${String(c.hair)}" en personaje "${c.id}". Opciones: ${HAIR_STYLES.join(", ")}.`);
    }
  }

  if (!Array.isArray(d.events)) {
    throw new Error("La escena debe tener una lista de 'events'.");
  }

  for (let i = 0; i < d.events.length; i++) {
    const ev = d.events[i];
    if (!ev || typeof ev !== "object") throw new Error(`Evento #${i + 1} no válido.`);

    if ("kind" in ev && ev.kind === "beat") {
      if (typeof (ev as SceneBeat).durationS !== "number" || (ev as SceneBeat).durationS < 0) {
        throw new Error(`Pausa en evento #${i + 1} debe tener una duración 'durationS' numérica positiva.`);
      }
    } else {
      const line = ev as Partial<SceneLine>;
      if (typeof line.characterId !== "string" || !characterIds.has(line.characterId)) {
        throw new Error(`Evento #${i + 1}: personaje desconocido "${String(line.characterId)}".`);
      }
      if (typeof line.text !== "string" || !line.text.trim()) {
        throw new Error(`Evento #${i + 1}: la línea debe contener un 'text' no vacío.`);
      }
    }
  }

  // `stageBodyStyle` y cualquier `bodyStyle`/`layers` heredados son legacy archivados: se quitan.
  delete d.stageBodyStyle;
  delete d.bodyStyle;

  return d as Scene;
}

// ──────────────────────────────────────────── presets ────────────────────────

/** Diálogo expresivo a dos voces con sentimientos e intenciones. */
export const DIALOGUE_SCENE: Scene = {
  version: 1,
  title: "Diálogo: Aria & Dante",
  stageAtmosphere: "void",
  characters: [
    {
      id: "aria",
      name: "Aria",
      body: "female",
      lang: "es",
      dialectPreset: "neutro",
      f0: 210,
      color: "#4fb6f2",
      stageX: -46,
    },
    {
      id: "dante",
      name: "Dante",
      body: "male",
      lang: "es",
      dialectPreset: "rioplatense",
      f0: 115,
      color: "#ffb347",
      stageX: 46,
    },
  ],
  events: [
    {
      characterId: "aria",
      text: "Hola Dante. ¿Notás cómo la línea de la cabeza se sigue dibujando sin recargar la imagen?",
      posture: "curious",
    },
    { kind: "beat", label: "pausa reflexiva", durationS: 0.5 },
    {
      characterId: "dante",
      text: "Totalmente. Sin cuerpo ni ropa, la anatomía de la cabeza queda despejada.",
      posture: "agreement",
    },
    { kind: "beat", label: "pausa", durationS: 0.4 },
    {
      characterId: "aria",
      text: "Sin mallas ni relleno pesado, la voz y el tracto vocal siguen siendo los protagonistas.",
      posture: "gesturing",
    },
    { kind: "beat", label: "pausa", durationS: 0.4 },
    {
      characterId: "dante",
      text: "Y al respirar y mirarnos, todo el conjunto se mueve en armonía.",
      posture: "emphatic",
    },
  ],
};

/** Soliloquio expresivo individual. */
export const SOLILOQUY_SCENE: Scene = {
  version: 1,
  title: "Soliloquio: Aria",
  stageAtmosphere: "spotlight",
  characters: [
    {
      id: "aria",
      name: "Aria",
      body: "female",
      lang: "es",
      dialectPreset: "neutro",
      f0: 205,
      color: "#4fb6f2",
      stageX: 0,
    },
  ],
  events: [
    {
      characterId: "aria",
      text: "Hola. Soy una voz hecha de aire y resonancia.",
      posture: "attentive",
    },
    { kind: "beat", label: "silencio", durationS: 0.5 },
    {
      characterId: "aria",
      text: "Mi voz sigue siendo el centro; aquí no hay cuerpo ni ropa que tapen la cabeza.",
      posture: "curious",
    },
    { kind: "beat", label: "silencio", durationS: 0.4 },
    {
      characterId: "aria",
      text: "Toda la física vocal proviene íntegra de CHIMERA.",
      posture: "thoughtful",
    },
  ],
};

export const DEMO_SCENE = DIALOGUE_SCENE;
