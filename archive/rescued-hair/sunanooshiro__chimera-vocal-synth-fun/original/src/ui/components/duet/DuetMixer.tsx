/**
 * DuetMixer: Studio Multi-Track Mixer component for multi-voice shows.
 *
 * Provides channel strips for individual performers and backing tracks:
 *  - Solo (S) / Mute (M) state toggles
 *  - Per-channel Volume faders (0% - 200%)
 *  - Stereo Pan sliders (-1.0 to +1.0)
 *  - Master "Reset", "Clear Solos", and "Unmute All" controls
 */
import { useEffect, useState } from "react";
import type { Transport, StemChannel } from "../../../show/transport.ts";

function colorForStem(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("катя") || n.includes("go_a")) return "#e056fd";
  if (n.includes("женя") || n.includes("володченко") || n.includes("курган")) return "#ff7675";
  if (n.includes("аміль") || n.includes("amil")) return "#00d2d3";
  if (n.includes("раміль") || n.includes("ramil")) return "#10ac84";
  if (n.includes("мінус") || n.includes("minus") || n.includes("backing")) return "#a4b0be";
  return "#54a0ff";
}

function shortName(fullName: string): string {
  if (fullName.includes("Катя")) return "Катя (Go_A)";
  if (fullName.includes("Женя")) return "Женя (Курган)";
  if (fullName.includes("Аміль")) return "Аміль";
  if (fullName.includes("Раміль")) return "Раміль";
  if (fullName.includes("мінус") || fullName.includes("Мінус") || fullName.includes("backing")) {
    return "Мінус (Beat)";
  }
  return fullName.split(" ")[0] || fullName;
}

function formatPan(pan: number): string {
  if (Math.abs(pan) < 0.05) return "C";
  if (pan < 0) return `${Math.round(Math.abs(pan) * 100)}L`;
  return `${Math.round(pan * 100)}R`;
}

export function DuetMixer(props: {
  transport: Transport;
  onClose?: () => void;
}) {
  const { transport, onClose } = props;
  const [, setTick] = useState(0);

  useEffect(() => {
    return transport.subscribe(() => setTick((t) => t + 1));
  }, [transport]);

  const stems: StemChannel[] = transport.getStems();
  if (stems.length === 0) {
    return null;
  }

  const handleResetAll = () => {
    for (const s of stems) {
      transport.setStemVolume(s.id, 1.0);
      transport.setStemMute(s.id, false);
      transport.setStemSolo(s.id, false);
    }
  };

  const handleClearSolos = () => {
    for (const s of stems) {
      transport.setStemSolo(s.id, false);
    }
  };

  const handleUnmuteAll = () => {
    for (const s of stems) {
      transport.setStemMute(s.id, false);
    }
  };

  return (
    <section className="duet-mixer" aria-label="Студійний мікшер">
      <div className="duet-mixer-head">
        <span className="duet-mixer-title">
          <span>🎛️</span> Студійний мікшер треків ({stems.length})
        </span>
        <div className="duet-mixer-actions">
          <button
            type="button"
            className="duet-mixer-btn"
            onClick={handleClearSolos}
            title="Зняти всі Solo"
          >
            Clear Solo
          </button>
          <button
            type="button"
            className="duet-mixer-btn"
            onClick={handleUnmuteAll}
            title="Увімкнути всі доріжки"
          >
            Unmute All
          </button>
          <button
            type="button"
            className="duet-mixer-btn"
            onClick={handleResetAll}
            title="Скинути баланс до 100%"
          >
            Reset
          </button>
          {onClose && (
            <button
              type="button"
              className="duet-mixer-btn close"
              onClick={onClose}
              title="Закрити мікшер"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div className="duet-mixer-strips">
        {stems.map((stem) => {
          const color = colorForStem(stem.name);
          const name = shortName(stem.name);
          const volPercent = Math.round(stem.volume * 100);

          return (
            <div key={stem.id} className="duet-channel-strip">
              <div className="duet-strip-name" title={stem.name}>
                <span
                  className="duet-strip-dot"
                  style={{ backgroundColor: color }}
                />
                <span style={{ color }}>{name}</span>
              </div>

              <div className="duet-strip-buttons">
                <button
                  type="button"
                  className={`duet-strip-btn solo ${stem.soloed ? "active" : ""}`}
                  onClick={() => transport.setStemSolo(stem.id, !stem.soloed)}
                  title={`Solo ${name}`}
                >
                  S
                </button>
                <button
                  type="button"
                  className={`duet-strip-btn mute ${stem.muted ? "active" : ""}`}
                  onClick={() => transport.setStemMute(stem.id, !stem.muted)}
                  title={`Mute ${name}`}
                >
                  M
                </button>
              </div>

              <div className="duet-strip-fader">
                <div className="duet-strip-label">
                  <span>Pan</span>
                  <span>{formatPan(stem.pan)}</span>
                </div>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={stem.pan}
                  onChange={(e) =>
                    transport.setStemPan(stem.id, parseFloat(e.target.value))
                  }
                  title={`Панорама: ${formatPan(stem.pan)}`}
                />
              </div>

              <div className="duet-strip-fader">
                <div className="duet-strip-label">
                  <span>Vol</span>
                  <span>{volPercent}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.8}
                  step={0.05}
                  value={stem.volume}
                  onChange={(e) =>
                    transport.setStemVolume(stem.id, parseFloat(e.target.value))
                  }
                  title={`Гучність: ${volPercent}%`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
