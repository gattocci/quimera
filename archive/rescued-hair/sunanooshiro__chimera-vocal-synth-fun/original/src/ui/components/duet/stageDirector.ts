/**
 * Stage Director: Manages camera placement and active performers on stage.
 * Reads declarative staging cues from `show.stages` in `show.json`,
 * with intelligent automatic fallback for multi-singer ensembles.
 */
import type { LoadedVoice, ShowFile } from "../../../show/types.ts";

export interface StageState {
  visibleVoices: LoadedVoice[];
  badge: string;
}

export function resolveStageState(
  show: ShowFile,
  voices: LoadedVoice[],
  currentTime: number,
  stageMode: "auto" | "all"
): StageState {
  if (!voices.length) {
    return { visibleVoices: [], badge: "" };
  }

  // 1. Manual override: show all performers together
  if (stageMode === "all" || voices.length <= 2) {
    return {
      visibleVoices: voices,
      badge: voices.length > 2 ? `👥 Всі виконавці (${voices.length})` : "",
    };
  }

  // 2. Declarative staging cues from show.json
  if (show.stages && show.stages.length > 0) {
    const cue = show.stages.find(
      (s) => currentTime >= s.start && currentTime < s.end
    );
    if (cue) {
      const active = voices.filter((v) =>
        cue.voices.some((pat) => v.name.toLowerCase().includes(pat.toLowerCase()))
      );
      if (active.length > 0) {
        return {
          visibleVoices: active,
          badge: cue.badge,
        };
      }
    }
  }

  // 3. Smart heuristics for ensemble concerts
  const hasZhenya = voices.some((v) => isZhenyaName(v.name));
  const hasKatya = voices.some((v) => isKatyaName(v.name));

  if (hasZhenya && hasKatya) {
    // Kurgan & Agregat feat. Go_A staging:
    // Katya Intro (0.00 – 26.30s)
    if (currentTime < 26.30) {
      const katya = voices.find((v) => isKatyaName(v.name));
      return {
        visibleVoices: katya ? [katya] : voices,
        badge: "✨ Катя Павленко (Go_A) — Інтро",
      };
    }

    // Chorus 1: Katya lead solo -> duo with Zhenya -> all 4
    if (currentTime >= 26.30 && currentTime < 50.85) {
      if (currentTime < 32.50) {
        const katya = voices.find((v) => isKatyaName(v.name));
        return {
          visibleVoices: katya ? [katya] : voices,
          badge: "✨ Катя Павленко — Приспів (Соло)",
        };
      }
      if (currentTime < 38.00) {
        const duo = voices.filter((v) => isKatyaName(v.name) || isZhenyaName(v.name));
        return {
          visibleVoices: duo.length > 0 ? duo : voices,
          badge: "🎙️ Катя Павленко & Женя Володченко",
        };
      }
      return {
        visibleVoices: voices,
        badge: "🔥 Всі разом — Наростання",
      };
    }

    // Verse 1: Zhenya solo rap
    if (currentTime >= 50.85 && currentTime < 94.50) {
      const zhenya = voices.find((v) => isZhenyaName(v.name));
      return {
        visibleVoices: zhenya ? [zhenya] : [voices[0]],
        badge: "🎙️ Женя Володченко (Курган) — Куплет 1",
      };
    }

    // Chorus 2: Ensemble
    if (currentTime >= 94.50 && currentTime < 117.00) {
      return {
        visibleVoices: voices,
        badge: "🔥 Хор — Всі разом (Приспів 2)",
      };
    }

    // Verse 2: Amil & Ramil rap with Zhenya
    if (currentTime >= 117.00 && currentTime < 141.00) {
      const boys = voices.filter((v) => !isKatyaName(v.name));
      return {
        visibleVoices: boys.length > 0 ? boys : voices,
        badge: "🎤 Аміль, Раміль & Женя — Куплет 2",
      };
    }

    // Chorus 3 & Bridge: Katya with full band
    if (currentTime >= 141.00 && currentTime < 165.00) {
      return {
        visibleVoices: voices,
        badge: "🔥 Всі разом — Кульмінація",
      };
    }

    // Grand Finale / Call & Response (165s+)
    return {
      visibleVoices: voices,
      badge: "💥 Гранд Фінал: Женя & Хор (ДА!)",
    };
  }

  // Generic fallback: all performers
  return {
    visibleVoices: voices,
    badge: `👥 Всі (${voices.length})`,
  };
}

function isZhenyaName(name: string): boolean {
  const s = name.toLowerCase();
  return s.includes("женя") || s.includes("володченко") || s.includes("курган") || s.includes("lead");
}

function isKatyaName(name: string): boolean {
  const s = name.toLowerCase();
  return s.includes("катя") || s.includes("павленко") || s.includes("go_a") || s.includes("go-a");
}
