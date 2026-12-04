/**
 * DuetPage (`?show=<id>`): Multi-voice concert player with 3D physical modeling
 * avatars, live articulator telemetry, and synchronized karaoke teleprompter.
 *
 * Decomposed architecture:
 *   - `DuetStage`: Responsive 3D stage layout with dynamic facing and avatar camera angles.
 *   - `DuetHead`: Individual 3D singer head connected to real-time `TeleTrack` frames.
 *   - `KaraokeDisplay`: Real-time word-level synchronized lyrics teleprompter.
 *   - `DuetControls`: Transport bar with play/pause, scrub slider, and timecodes.
 *   - `stageDirector`: Dynamic staging cues and active performer detection.
 */
import { useEffect, useState } from "react";
import { Transport } from "../../show/transport.ts";
import { TeleTrack } from "../../show/tele.ts";
import { g2p } from "../speech.ts";
import { lyricsToSyllables } from "../../wasm/engine.ts";
import { sungWords, type Melody } from "../../show/words.ts";
import type {
  KaraokeData,
  LoadedShow,
  LoadedVoice,
  ShowFile,
  SingerStyle,
} from "../../show/types.ts";
import { DuetStage } from "./duet/DuetStage.tsx";
import { DuetControls } from "./duet/DuetControls.tsx";
import { DuetMixer } from "./duet/DuetMixer.tsx";
import { resolveStageState } from "./duet/stageDirector.ts";

async function fetchOk(url: string): Promise<Response> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status} ${r.statusText}`);
  return r;
}

function resolveSingerStyle(
  voiceName: string,
  styleHint?: SingerStyle,
  showTitle = ""
): SingerStyle {
  if (styleHint) return styleHint;
  const n = voiceName.toLowerCase();
  const t = showTitle.toLowerCase();

  if (n.includes("катя") || n.includes("павленко") || n.includes("go_a") || n.includes("go-a")) {
    return "katya";
  }
  if (n.includes("аміль") || n.includes("amil")) {
    return "amil";
  }
  if (n.includes("раміль") || n.includes("ramil")) {
    return "ramil";
  }
  if (n.includes("женя") || n.includes("володченко") || n.includes("курган") || t.includes("курган")) {
    return "zhenya";
  }
  if (n.includes("кузьма") || n.includes("зеник") || t.includes("кузьма") || t.includes("зеник")) {
    return "kuzma";
  }
  return "default";
}

export function DuetPage(props: { id: string }) {
  const base = `${import.meta.env.BASE_URL}shows/${props.id}/`;
  const [transport, setTransport] = useState<Transport | null>(null);
  const [loaded, setLoaded] = useState<LoadedShow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showKaraoke, setShowKaraoke] = useState(true);
  const [showMixer, setShowMixer] = useState(false);
  const [stageMode, setStageMode] = useState<"auto" | "all">("auto");
  const [, setTick] = useState(0);

  // Initialize transport once on mount
  useEffect(() => {
    const t = new Transport();
    setTransport(t);
    return () => t.dispose();
  }, []);

  // Load show configuration, audio, telemetry tracks, and karaoke data
  useEffect(() => {
    if (!transport) return;
    let live = true;
    setLoaded(null);

    (async () => {
      const show = (await (await fetchOk(base + "show.json")).json()) as ShowFile;
      if (!show.voices?.length || !show.audio) {
        throw new Error("show.json needs audio and voices");
      }

      // Check for explicitly configured individual voice and backing stems
      const stemSpecs: { id: string; name: string; url: string; pan?: number }[] = [];
      const hasExplicitStems = show.voices.every((v) => Boolean(v.audio));

      if (hasExplicitStems) {
        for (const v of show.voices) {
          if (v.audio) {
            let pan = 0;
            const s = v.style || "";
            if (s === "katya") pan = 0.12;
            else if (s === "zhenya") pan = -0.12;
            else if (s === "amil") pan = -0.42;
            else if (s === "ramil") pan = 0.42;

            stemSpecs.push({
              id: v.name,
              name: v.name,
              url: base + v.audio,
              pan,
            });
          }
        }
        if (show.backing) {
          stemSpecs.push({
            id: "backing",
            name: "Мінус / Інструментал",
            url: base + show.backing,
            pan: 0,
          });
        }
      }

      let loadedStems = false;
      if (stemSpecs.length >= 2) {
        try {
          const stemBuffers = await Promise.all(
            stemSpecs.map(async (spec) => ({
              id: spec.id,
              name: spec.name,
              pan: spec.pan,
              data: await (await fetchOk(spec.url)).arrayBuffer(),
            }))
          );
          await transport.loadStems(stemBuffers);
          loadedStems = true;
        } catch (stemErr) {
          console.warn("Could not load separate stems, falling back to full mix:", stemErr);
          loadedStems = false;
        }
      }

      const [audio, ...teles] = await Promise.all([
        loadedStems ? Promise.resolve(new ArrayBuffer(0)) : fetchOk(base + show.audio).then((r) => r.arrayBuffer()),
        ...show.voices.map((v) => fetchOk(base + v.tele).then((r) => r.arrayBuffer())),
      ]);

      if (!loadedStems) {
        await transport.load(audio);
      }

      const karaoke: KaraokeData | null = show.karaoke
        ? await fetchOk(base + show.karaoke)
            .then((r) => r.json() as Promise<KaraokeData>)
            .catch(() => null)
        : null;

      const melodies = await Promise.all(
        show.voices.map((v) =>
          v.melody ? fetchOk(base + v.melody).then((r) => r.json() as Promise<Melody>) : null
        )
      );

      if (melodies.some(Boolean)) {
        await g2p.load().catch(() => {});
      }

      const words = melodies.map((m) => {
        if (!m) return null;
        try {
          const sounding = m.notes.filter((n) => n[0] > 0).length;
          let syls = m.syllables;
          if (syls && syls.length === m.notes.length && syls.length !== sounding) {
            syls = syls.filter((_, idx) => m.notes[idx][0] > 0);
          }
          if (!syls || syls.length !== sounding) {
            try {
              syls = lyricsToSyllables(m.lyrics);
            } catch {
              syls = [];
            }
          }
          return sungWords(m, syls, show.spell);
        } catch (e) {
          console.warn("duet: no words for a voice:", e);
          return null;
        }
      });

      const voices: LoadedVoice[] = show.voices.map((v, i) => ({
        name: v.name,
        track: new TeleTrack(teles[i]),
        words: words[i],
        style: resolveSingerStyle(v.name, v.style, show.title),
      }));

      if (live) setLoaded({ show, voices, karaoke });
    })().catch((e: unknown) => {
      if (live) setError(e instanceof Error ? e.message : String(e));
    });

    return () => {
      live = false;
    };
  }, [base, transport]);

  // Periodic transport ticker for UI updates
  useEffect(() => {
    if (!transport) return;
    const off = transport.subscribe(() => setTick((n) => n + 1));
    const id = setInterval(() => transport.isPlaying && setTick((n) => n + 1), 250);
    return () => {
      off();
      clearInterval(id);
    };
  }, [transport]);

  if (error) {
    return (
      <div className="duet">
        <p className="duet-msg error">This show could not load: {error}</p>
      </div>
    );
  }

  const st = transport?.state ?? { playing: false, time: 0, duration: 0, epoch: 0 };
  const title = loaded?.show.title ?? "Loading…";

  const { visibleVoices, badge: stageBadge } = loaded
    ? resolveStageState(loaded.show, loaded.voices, st.time, stageMode)
    : { visibleVoices: [], badge: "" };

  return (
    <div className="duet">
      <header className="duet-top">
        <a href={import.meta.env.BASE_URL} className="duet-karaoke-btn" title="Повернутися до синтезатора" style={{ textDecoration: "none" }}>
          ← Лабораторія
        </a>
        <span className="wordmark">Chimera</span>
        <span className="duet-title">{title}</span>
        {loaded && loaded.voices.length > 2 && (
          <button
            type="button"
            className="duet-stage-btn"
            onClick={() => setStageMode((m) => (m === "auto" ? "all" : "auto"))}
            title={
              stageMode === "auto"
                ? "Показати всіх виконавців"
                : "Увімкнути авто-перемикання сцени"
            }
          >
            {stageMode === "auto" ? "🎭 Сцена: Авто" : "👥 Всі (4)"}
          </button>
        )}
        {stageBadge && <span className="duet-stage-indicator">{stageBadge}</span>}
        {loaded?.karaoke && (
          <button
            type="button"
            className={`duet-karaoke-btn ${showKaraoke ? "active" : ""}`}
            onClick={() => setShowKaraoke((v) => !v)}
            title={showKaraoke ? "Приховати караоке" : "Показати караоке"}
          >
            {showKaraoke ? "Караоке" : "Текст"}
          </button>
        )}
        {transport?.hasStems() && (
          <button
            type="button"
            className={`duet-karaoke-btn ${showMixer ? "active" : ""}`}
            onClick={() => setShowMixer((v) => !v)}
            title={showMixer ? "Сховати мікшер" : "Відкрити студійний мікшер треків"}
          >
            🎛️ Мікшер ({transport.getStems().length})
          </button>
        )}
      </header>

      {showMixer && transport && (
        <DuetMixer
          transport={transport}
          onClose={() => setShowMixer(false)}
        />
      )}

      {loaded && transport ? (
        <DuetStage
          voices={visibleVoices}
          show={loaded.show}
          transport={transport}
          karaoke={loaded.karaoke}
          showKaraoke={showKaraoke}
        />
      ) : (
        <main className="duet-heads">
          <p className="duet-msg">Loading the song…</p>
        </main>
      )}

      <DuetControls
        transport={transport}
        playing={st.playing}
        time={st.time}
        duration={st.duration}
        disabled={!loaded}
      />
    </div>
  );
}
